// Ember Wardens — grid: terrain lookup, movement costs, BFS ranges, paths.
import { GRID_W, GRID_H, MAP_ROWS, TERRAIN } from './config.js';

export function inBounds(x, y) {
  return x >= 0 && x < GRID_W && y >= 0 && y < GRID_H;
}

export function terrainAt(x, y) {
  if (!inBounds(x, y)) return null;
  return MAP_ROWS[y][x];
}

export function terrainDef(x, y) {
  const code = terrainAt(x, y);
  return code ? TERRAIN[code] : null;
}

export function moveCost(x, y) {
  const def = terrainDef(x, y);
  return def ? def.moveCost : 99;
}

export function isPassable(x, y) {
  return moveCost(x, y) < 90;
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function chebyshev(ax, ay, bx, by) {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

function neighbours(x, y) {
  return [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ].filter(([nx, ny]) => inBounds(nx, ny));
}

// BFS over movement cost. occupied is a Set of "x,y" tiles that block movement
// (other units); the start tile is always allowed. Returns Map "x,y" -> cost spent.
export function tilesInMoveRange(unit, occupied) {
  const startKey = `${unit.x},${unit.y}`;
  const cost = new Map([[startKey, 0]]);
  const queue = [{ x: unit.x, y: unit.y, spent: 0 }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [nx, ny] of neighbours(cur.x, cur.y)) {
      const key = `${nx},${ny}`;
      if (occupied.has(key) && key !== startKey) continue;
      if (!isPassable(nx, ny)) continue;
      const next = cur.spent + moveCost(nx, ny);
      if (next > unit.move) continue;
      if (cost.has(key) && cost.get(key) <= next) continue;
      cost.set(key, next);
      queue.push({ x: nx, y: ny, spent: next });
    }
  }
  cost.delete(startKey);
  return cost;
}

// Tiles within attack range (Chebyshev distance, min..max) from a tile.
export function tilesInAttackRange(x, y, rangeMin, rangeMax) {
  const out = [];
  for (let ty = 0; ty < GRID_H; ty++) {
    for (let tx = 0; tx < GRID_W; tx++) {
      const d = chebyshev(x, y, tx, ty);
      if (d >= rangeMin && d <= rangeMax) out.push({ x: tx, y: ty });
    }
  }
  return out;
}

// Shortest path (BFS, unweighted steps through passable, unoccupied tiles)
// from (sx,sy) to (tx,ty). Returns array of {x,y} steps excluding the start.
export function findPath(sx, sy, tx, ty, occupied) {
  const startKey = `${sx},${sy}`;
  const targetKey = `${tx},${ty}`;
  if (startKey === targetKey) return [];
  const prev = new Map([[startKey, null]]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [nx, ny] of neighbours(cur.x, cur.y)) {
      const key = `${nx},${ny}`;
      if (prev.has(key)) continue;
      if (!isPassable(nx, ny)) continue;
      if (occupied.has(key) && key !== targetKey) continue;
      prev.set(key, `${cur.x},${cur.y}`);
      if (key === targetKey) {
        const path = [];
        let k = key;
        while (k !== startKey) {
          const [px, py] = k.split(',').map(Number);
          path.unshift({ x: px, y: py });
          k = prev.get(k);
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

export function highGroundBonus(x, y) {
  const def = terrainDef(x, y);
  return def && def.highGround;
}

export function forestCover(x, y) {
  const def = terrainDef(x, y);
  return !!(def && def.defence);
}

export function lanternTiles() {
  const out = [];
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      if (MAP_ROWS[y][x] === 'L') out.push({ x, y });
    }
  }
  return out;
}

export function adjacentToLantern(x, y) {
  return lanternTiles().some((t) => manhattan(x, y, t.x, t.y) === 1);
}
