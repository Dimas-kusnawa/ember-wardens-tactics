// Ember Wardens — deterministic ?shot= scenes: stage a fixed real game state.
import { tilesInMoveRange, tilesInAttackRange } from './grid.js';
import { canAttack, computeHitChance, computeDamagePreview } from './units.js';

function occupiedSet(units, excludeId) {
  const set = new Set();
  for (const u of units) {
    if (u.alive && u.id !== excludeId) set.add(`${u.x},${u.y}`);
  }
  return set;
}

function refreshRanges(s) {
  const sel = s.selected;
  if (!sel) {
    s.moveRange = new Map();
    s.attackRange = [];
    return;
  }
  s.moveRange = sel.moved ? new Map() : tilesInMoveRange(sel, occupiedSet([...s.wardens, ...s.enemies], sel.id));
  s.attackRange = sel.attacked ? [] : tilesInAttackRange(sel.x, sel.y, sel.rangeMin, sel.rangeMax);
}

function refreshPreview(s, target) {
  if (!target || !s.selected || !canAttack(s.selected, target)) {
    s.preview = null;
    return;
  }
  const { chance, reasons } = computeHitChance(s.selected, target);
  const { damage, reasons: dmgReasons } = computeDamagePreview(s.selected, target);
  s.preview = { attacker: s.selected, target, damage, chance, reasons: [...reasons, ...dmgReasons] };
}

function place(s, name, x, y) {
  const u = [...s.wardens, ...s.enemies].find((v) => v.name === name && v.alive);
  if (u) {
    u.x = x;
    u.y = y;
  }
  return u;
}

// Stage `s` for the named shot. Returns the frozen clock time for the render.
export function stageShot(name, s) {
  s.hint = '';
  s.floats = [];
  s.cursor.visible = false;
  if (name === 'play') {
    s.screen = 'play';
    s.phase = 'player';
    s.round = 2;
    s.damageDealt = 6;
    s.kills = 1;
    // One wisp already banished.
    const fallen = s.enemies.find((e) => e.cls === 'wisp' && e.x === 8);
    if (fallen) {
      fallen.alive = false;
      fallen.hp = 0;
    }
    place(s, 'Sera', 5, 4);
    place(s, 'Ivo', 3, 6);
    place(s, 'Mira', 6, 6);
    place(s, 'Bram', 7, 5);
    place(s, 'Wisp', 6, 4);
    place(s, 'Stalker', 7, 2);
    place(s, 'Brute', 4, 1);
    const sera = s.wardens.find((w) => w.name === 'Sera');
    sera.moved = false;
    sera.attacked = false;
    s.selected = sera;
    s.hover = { x: 6, y: 4 };
    refreshRanges(s);
    const wisp = s.enemies.find((e) => e.alive && e.x === 6 && e.y === 4);
    refreshPreview(s, wisp);
    s.log = [
      'Round 2 — your turn.',
      'Sera moved beside the Ember Lantern (+1 HP next turn).',
      'Wisp banished by Ivo! (4 dmg, hit 90%)',
      'Stalker lurks at the treeline…',
    ];
    s.hint = 'Sera is selected — hover the wisp to see the damage preview, then click it to attack.';
    return 3.0;
  }
  if (name === 'play2') {
    s.screen = 'play';
    s.phase = 'player';
    s.round = 3;
    s.damageDealt = 14;
    s.kills = 1;
    const fallen = s.enemies.find((e) => e.cls === 'wisp' && e.x === 8);
    if (fallen) {
      fallen.alive = false;
      fallen.hp = 0;
    }
    place(s, 'Sera', 4, 3);
    place(s, 'Ivo', 3, 5);
    place(s, 'Mira', 5, 5);
    place(s, 'Bram', 6, 6);
    place(s, 'Wisp', 2, 1);
    place(s, 'Stalker', 5, 3);
    place(s, 'Brute', 4, 2);
    const mira = s.wardens.find((w) => w.name === 'Mira');
    mira.moved = true;
    mira.attacked = false;
    s.selected = mira;
    s.hover = { x: 5, y: 3 };
    refreshRanges(s);
    const stalker = s.enemies.find((e) => e.alive && e.cls === 'stalker');
    refreshPreview(s, stalker);
    s.log = [
      'Round 3 — your turn.',
      'Enemy turn ended: Brute slammed Bram for 5 (armour soaked 1).',
      'Mira ignores the forest cover — her staff sees through it.',
      'Stalker is 2 tiles away: perfect Lantern Staff range.',
    ];
    s.hint = 'Mira has already moved — now pick her target. The stalker is in range 2.';
    return 3.0;
  }
  if (name === 'victory') {
    s.screen = 'victory';
    s.phase = 'player';
    s.round = 4;
    s.damageDealt = 42;
    s.kills = 5;
    for (const e of s.enemies) {
      e.alive = false;
      e.hp = 0;
    }
    place(s, 'Sera', 5, 4);
    place(s, 'Ivo', 4, 5);
    place(s, 'Mira', 6, 5);
    place(s, 'Bram', 5, 6);
    s.selected = null;
    s.moveRange = new Map();
    s.attackRange = [];
    s.preview = null;
    s.log = [
      'Round 4 — the last wisp falls!',
      'Mira banished the final Shadow Wisp (4 dmg).',
      'The Ember Lantern burns bright again.',
    ];
    s.hint = 'Victory! Press R to play again.';
    return 3.0;
  }
  // start (default): title screen.
  s.screen = 'title';
  s.phase = 'player';
  s.round = 1;
  s.selected = null;
  s.moveRange = new Map();
  s.attackRange = [];
  s.preview = null;
  s.log = ['The grove is quiet… for now.'];
  return 3.0;
}
