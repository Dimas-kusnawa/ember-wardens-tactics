// Ember Wardens — enemy AI: move toward the nearest warden, attack when in range.
import { tilesInMoveRange, tilesInAttackRange, findPath, manhattan, chebyshev } from './grid.js';
import { canAttack, resolveAttack } from './units.js';

function occupiedSet(units, excludeId) {
  const set = new Set();
  for (const u of units) {
    if (u.alive && u.id !== excludeId) set.add(`${u.x},${u.y}`);
  }
  return set;
}

// Plan one enemy's turn. Returns an event list the game animates and logs:
// [{type:'move', from, to}, {type:'attack', target, result} | {type:'idle'}]
export function planEnemyTurn(enemy, wardens, allUnits, rng) {
  const events = [];
  const liveWardens = wardens.filter((w) => w.alive);
  if (liveWardens.length === 0) return events;

  const nearest = liveWardens
    .map((w) => ({ w, d: manhattan(enemy.x, enemy.y, w.x, w.y) }))
    .sort((a, b) => a.d - b.d || a.w.hp - b.w.hp)[0].w;

  // If already able to attack someone, strike the weakest in range.
  let target = liveWardens.filter((w) => canAttack(enemy, w))
    .sort((a, b) => a.hp - b.hp)[0];

  if (!target) {
    // Move: BFS reachable tiles, pick the one closest to the nearest warden
    // that can attack from there; otherwise the closest tile overall.
    const occupied = occupiedSet(allUnits, enemy.id);
    const reachable = tilesInMoveRange(enemy, occupied);
    let best = null;
    let bestScore = Infinity;
    for (const key of reachable.keys()) {
      const [tx, ty] = key.split(',').map(Number);
      const d = manhattan(tx, ty, nearest.x, nearest.y);
      const inRange = chebyshev(tx, ty, nearest.x, nearest.y) >= enemy.rangeMin
        && chebyshev(tx, ty, nearest.x, nearest.y) <= enemy.rangeMax;
      const score = inRange ? d - 100 : d;
      if (score < bestScore) {
        bestScore = score;
        best = { x: tx, y: ty };
      }
    }
    if (best) {
      const path = findPath(enemy.x, enemy.y, best.x, best.y, occupied);
      if (path && path.length > 0) {
        const from = { x: enemy.x, y: enemy.y };
        enemy.x = best.x;
        enemy.y = best.y;
        events.push({ type: 'move', unit: enemy, from, to: { x: best.x, y: best.y } });
      }
    }
    enemy.moved = true;
    target = liveWardens.filter((w) => canAttack(enemy, w))
      .sort((a, b) => a.hp - b.hp)[0];
  }

  if (target) {
    const result = resolveAttack(enemy, target, rng);
    events.push({ type: 'attack', unit: enemy, target, result });
  } else {
    events.push({ type: 'idle', unit: enemy });
  }
  return events;
}

// Run a whole enemy phase, one enemy at a time. Returns all events in order.
export function takeEnemyTurn(enemies, wardens, allUnits, rng) {
  const allEvents = [];
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    allEvents.push(...planEnemyTurn(enemy, wardens, allUnits, rng));
  }
  return allEvents;
}
