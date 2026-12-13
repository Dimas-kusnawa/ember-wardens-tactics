// Ember Wardens — boot, game loop, state machine (title / play / enemy-phase / victory / defeat).
import { CANVAS_W, CANVAS_H, WARDEN_ROSTER, ENEMY_ROSTER, LANTERN_HEAL } from './config.js';
import { mulberry32 } from './rng.js';
import { tilesInMoveRange, tilesInAttackRange, adjacentToLantern } from './grid.js';
import { makeWarden, makeEnemy, resetUnitIdCounter, canAttack, computeHitChance, computeDamagePreview, resolveAttack } from './units.js';
import { takeEnemyTurn } from './ai.js';
import { tileFromPixel, makeCursor, moveCursor, keyAction } from './input.js';
import { drawBoard, drawTitleScreen, drawEndScreen, endTurnRect } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const rng = mulberry32(seed);

const s = {
  screen: 'title',
  phase: 'player',
  round: 1,
  wardens: [],
  enemies: [],
  selected: null,
  moveRange: new Map(),
  attackRange: [],
  hover: null,
  preview: null,
  log: [],
  floats: [],
  cursor: makeCursor(),
  hint: '',
  damageDealt: 0,
  kills: 0,
  enemyEvents: [],
  enemyTimer: 0,
  t: 0,
  shotMode: !!shotName,
  shotT: 3.0,
};

function occupiedSet(excludeId) {
  const set = new Set();
  for (const u of [...s.wardens, ...s.enemies]) {
    if (u.alive && u.id !== excludeId) set.add(`${u.x},${u.y}`);
  }
  return set;
}

function logLine(text) {
  s.log.push(text);
  if (s.log.length > 12) s.log.shift();
}

function addFloat(x, y, text, colour) {
  s.floats.push({ x, y, text, colour, ttl: 1.4 });
}

function tilePixelCenter(x, y) {
  return { x: 40 + x * 64 + 32, y: 128 + y * 64 + 32 };
}

function newGame() {
  resetUnitIdCounter();
  s.wardens = WARDEN_ROSTER.map(makeWarden);
  s.enemies = ENEMY_ROSTER.map(makeEnemy);
  s.screen = 'play';
  s.phase = 'player';
  s.round = 1;
  s.selected = null;
  s.moveRange = new Map();
  s.attackRange = [];
  s.hover = null;
  s.preview = null;
  s.log = ['Round 1 — your turn. Defend the Ember Lantern!'];
  s.floats = [];
  s.damageDealt = 0;
  s.kills = 0;
  s.enemyEvents = [];
  s.hint = 'Click a warden to select it.';
}

function refreshRanges() {
  const sel = s.selected;
  if (!sel || !sel.alive) {
    s.moveRange = new Map();
    s.attackRange = [];
    return;
  }
  s.moveRange = sel.moved ? new Map() : tilesInMoveRange(sel, occupiedSet(sel.id));
  s.attackRange = sel.attacked ? [] : tilesInAttackRange(sel.x, sel.y, sel.rangeMin, sel.rangeMax);
}

function refreshPreview() {
  if (!s.hover || !s.selected || s.screen !== 'play' || s.phase !== 'player') {
    s.preview = null;
    return;
  }
  const target = s.enemies.find((e) => e.alive && e.x === s.hover.x && e.y === s.hover.y);
  if (!target || !canAttack(s.selected, target)) {
    s.preview = null;
    return;
  }
  const { chance, reasons } = computeHitChance(s.selected, target);
  const { damage, reasons: dmgReasons } = computeDamagePreview(s.selected, target);
  s.preview = { attacker: s.selected, target, damage, chance, reasons: [...reasons, ...dmgReasons] };
}

function selectUnit(unit) {
  s.selected = unit;
  s.cursor.x = unit.x;
  s.cursor.y = unit.y;
  // Tell the player what this warden can still do this round.
  s.hint = `${unit.name} selected — ${unit.moved ? 'already moved' : `can move ${unit.move}`} • ${unit.attacked ? 'already attacked' : `range ${unit.rangeMin === unit.rangeMax ? unit.rangeMax : unit.rangeMin + '–' + unit.rangeMax}, ${unit.dmg} dmg`}.`;
  refreshRanges();
  refreshPreview();
}

function deselect() {
  s.selected = null;
  s.moveRange = new Map();
  s.attackRange = [];
  s.preview = null;
}

function tryAttack(target) {
  const attacker = s.selected;
  if (!attacker || !canAttack(attacker, target)) return false;
  const result = resolveAttack(attacker, target, rng);
  const c = tilePixelCenter(target.x, target.y);
  if (result.hit) {
    s.damageDealt += result.damage;
    addFloat(c.x, c.y - 30, `-${result.damage}`, '#ffd166');
    logLine(`${attacker.name} hit ${target.name} for ${result.damage} (${result.chance}%, rolled ${result.roll}).`);
    if (!target.alive) {
      s.kills += 1;
      logLine(`${target.name} banished! (${s.kills}/5)`);
      addFloat(c.x, c.y - 52, 'BANISHED!', '#c084fc');
    }
  } else {
    const why = result.reasons.find((r) => r.includes('Forest')) ? ' — forest cover' : result.reasons.find((r) => r.includes('High')) ? ' — high ground missed' : '';
    addFloat(c.x, c.y - 30, 'MISS', '#ff8a8a');
    logLine(`${attacker.name} MISSED ${target.name} (${result.chance}%, rolled ${result.roll})${why}.`);
  }
  refreshRanges();
  refreshPreview();
  checkEnd();
  return true;
}

function tryMove(tile) {
  const unit = s.selected;
  if (!unit || unit.moved) return false;
  if (!s.moveRange.has(`${tile.x},${tile.y}`)) return false;
  unit.x = tile.x;
  unit.y = tile.y;
  unit.moved = true;
  refreshRanges();
  refreshPreview();
  return true;
}

function checkEnd() {
  if (s.enemies.every((e) => !e.alive)) {
    s.screen = 'victory';
    logLine('Victory! The grove is safe.');
    return;
  }
  if (s.wardens.every((w) => !w.alive)) {
    s.screen = 'defeat';
    logLine('Defeat… the wardens have fallen.');
  }
}

function endTurn() {
  if (s.screen !== 'play' || s.phase !== 'player') return;
  // Lantern heal: wardens ending the turn beside the Ember Lantern recover 1 HP.
  for (const w of s.wardens) {
    if (w.alive && adjacentToLantern(w.x, w.y) && w.hp < w.maxHp) {
      w.hp = Math.min(w.maxHp, w.hp + LANTERN_HEAL);
      logLine(`${w.name} rests by the Ember Lantern (+${LANTERN_HEAL} HP).`);
    }
  }
  deselect();
  s.phase = 'enemy';
  s.enemyEvents = takeEnemyTurn(s.enemies, s.wardens, [...s.wardens, ...s.enemies], rng);
  s.enemyTimer = 0.5;
  logLine('— Enemy turn —');
  checkEnd();
}

function applyEnemyEvent(ev) {
  if (ev.type === 'move') {
    const c = tilePixelCenter(ev.to.x, ev.to.y);
    addFloat(c.x, c.y - 30, `${ev.unit.name} moves`, '#c084fc');
    logLine(`${ev.unit.name} creeps closer.`);
  } else if (ev.type === 'attack') {
    const c = tilePixelCenter(ev.target.x, ev.target.y);
    if (ev.result.hit) {
      addFloat(c.x, c.y - 30, `-${ev.result.damage}`, '#ff8a8a');
      logLine(`${ev.unit.name} hit ${ev.target.name} for ${ev.result.damage}.`);
      if (!ev.target.alive) logLine(`${ev.target.name} has fallen!`);
    } else {
      addFloat(c.x, c.y - 30, 'MISS', '#b8aed4');
      logLine(`${ev.unit.name} missed ${ev.target.name} (${ev.result.chance}%).`);
    }
  }
  checkEnd();
}

function update(dt) {
  s.t += dt;
  for (const f of s.floats) {
    f.ttl -= dt;
    f.y -= dt * 24;
  }
  s.floats = s.floats.filter((f) => f.ttl > 0);
  if (s.phase === 'enemy' && s.screen === 'play') {
    s.enemyTimer -= dt;
    if (s.enemyTimer <= 0) {
      if (s.enemyEvents.length > 0) {
        applyEnemyEvent(s.enemyEvents.shift());
        s.enemyTimer = 0.45;
      } else {
        s.phase = 'player';
        s.round += 1;
        for (const w of s.wardens) {
          w.moved = false;
          w.attacked = false;
        }
        logLine(`Round ${s.round} — your turn.`);
        checkEnd();
      }
    }
  }
}

function render() {
  const t = s.shotMode ? s.shotT : s.t;
  if (s.screen === 'title') {
    drawTitleScreen(ctx, s, t);
    return;
  }
  if (s.screen === 'victory') {
    drawBoard(ctx, s, t);
    drawEndScreen(ctx, s, true);
    return;
  }
  if (s.screen === 'defeat') {
    drawBoard(ctx, s, t);
    drawEndScreen(ctx, s, false);
    return;
  }
  drawBoard(ctx, s, t);
}

// ---- input ----
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (CANVAS_W / r.width), y: (e.clientY - r.top) * (CANVAS_H / r.height) };
}

function onTileClick(tile) {
  if (s.screen !== 'play' || s.phase !== 'player') return;
  const enemy = s.enemies.find((e) => e.alive && e.x === tile.x && e.y === tile.y);
  if (enemy && s.selected) {
    if (tryAttack(enemy)) return;
  }
  const warden = s.wardens.find((w) => w.alive && w.x === tile.x && w.y === tile.y);
  if (warden) {
    selectUnit(warden);
    return;
  }
  if (s.selected) tryMove(tile);
}

function onPress(x, y) {
  if (s.screen === 'title') {
    newGame();
    return;
  }
  if (s.screen === 'victory' || s.screen === 'defeat') {
    newGame();
    return;
  }
  const btn = endTurnRect();
  if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
    endTurn();
    return;
  }
  const tile = tileFromPixel(x, y);
  if (tile) {
    s.cursor.x = tile.x;
    s.cursor.y = tile.y;
    s.cursor.visible = true;
    onTileClick(tile);
  }
}

canvas.addEventListener('mousedown', (e) => {
  const p = canvasPos(e);
  onPress(p.x, p.y);
});

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  s.hover = tileFromPixel(p.x, p.y);
  refreshPreview();
});

canvas.addEventListener('mouseleave', () => {
  s.hover = null;
  refreshPreview();
});

window.addEventListener('keydown', (e) => {
  const action = keyAction(e.code);
  if (!action) return;
  if (action === 'restart') {
    newGame();
    return;
  }
  if (s.screen === 'title' && (action === 'confirm' || action === 'endturn')) {
    newGame();
    return;
  }
  if ((s.screen === 'victory' || s.screen === 'defeat') && (action === 'confirm' || action === 'endturn')) {
    newGame();
    return;
  }
  if (s.screen !== 'play') return;
  if (action === 'endturn') {
    endTurn();
    return;
  }
  if (s.phase !== 'player') return;
  if (action === 'cancel') {
    deselect();
    return;
  }
  if (action === 'cycle') {
    e.preventDefault();
    const alive = s.wardens.filter((w) => w.alive && !(w.moved && w.attacked));
    if (alive.length === 0) return;
    const idx = s.selected ? alive.indexOf(s.selected) : -1;
    selectUnit(alive[(idx + 1) % alive.length]);
    return;
  }
  if (action.startsWith('select')) {
    const n = Number(action.slice(6)) - 1;
    const w = s.wardens[n];
    if (w && w.alive) selectUnit(w);
    return;
  }
  if (action === 'up') moveCursor(s.cursor, 0, -1);
  else if (action === 'down') moveCursor(s.cursor, 0, 1);
  else if (action === 'left') moveCursor(s.cursor, -1, 0);
  else if (action === 'right') moveCursor(s.cursor, 1, 0);
  else if (action === 'confirm') onTileClick({ x: s.cursor.x, y: s.cursor.y });
});

// ---- boot ----
newGame();
s.screen = 'title';
if (shotName) {
  s.shotT = stageShot(shotName, s);
  // Keep the scene alive for the headless screenshot: frozen clock, no updates.
  render();
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
