// Ember Wardens — config: grid, terrain, unit classes, map layout, colours, tuning.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const GRID_W = 10;
export const GRID_H = 8;
export const TILE = 64;
export const BOARD_X = 40;
export const BOARD_Y = 128;
export const BOARD_W = GRID_W * TILE;
export const BOARD_H = GRID_H * TILE;

// Terrain codes: '.' meadow, 'F' old forest, 'H' high rock, 'R' shallow river, 'L' lantern stone.
export const MAP_ROWS = [
  '..F....H..',
  '..F...H...',
  '.F..RR..F.',
  '...RR...F.',
  '.F..L...H.',
  '..F..RR...',
  '...F.RR.F.',
  '.......F..',
];

export const TERRAIN = {
  '.': { name: 'Meadow', moveCost: 1, defence: false, highGround: false, colour: '#3d5a34', edge: '#2c4226' },
  F: { name: 'Old Forest', moveCost: 2, defence: true, highGround: false, colour: '#24402a', edge: '#16281a' },
  H: { name: 'High Rock', moveCost: 1, defence: false, highGround: true, colour: '#5c5648', edge: '#3d392f' },
  R: { name: 'Shallow River', moveCost: 2, defence: false, highGround: false, colour: '#2b4d6b', edge: '#1d3549' },
  L: { name: 'Ember Lantern', moveCost: 99, defence: false, highGround: false, colour: '#6b5320', edge: '#463512' },
};

export const WARDEN_CLASSES = {
  blade: { key: 'blade', name: 'Blade Warden', weapon: 'Ember Sword', move: 4, rangeMin: 1, rangeMax: 1, dmg: 5, hp: 12, colour: '#2ec4b6', dark: '#0f766e', glyph: 'sword' },
  bow: { key: 'bow', name: 'Longbow Warden', weapon: 'Grove Longbow', move: 3, rangeMin: 2, rangeMax: 3, dmg: 4, hp: 9, colour: '#7ec850', dark: '#3f7a28', glyph: 'bow' },
  mage: { key: 'mage', name: 'Lantern Mage', weapon: 'Lantern Staff', move: 3, rangeMin: 2, rangeMax: 2, dmg: 4, hp: 8, colour: '#f4b942', dark: '#a97b12', glyph: 'staff' },
  shield: { key: 'shield', name: 'Shieldbearer', weapon: 'Tower Shield', move: 3, rangeMin: 1, rangeMax: 1, dmg: 3, hp: 16, colour: '#6aa8d8', dark: '#2f5f8a', glyph: 'shield' },
};

export const WARDEN_ROSTER = [
  { cls: 'blade', name: 'Sera', x: 2, y: 6 },
  { cls: 'bow', name: 'Ivo', x: 4, y: 7 },
  { cls: 'mage', name: 'Mira', x: 6, y: 7 },
  { cls: 'shield', name: 'Bram', x: 7, y: 6 },
];

export const ENEMY_CLASSES = {
  wisp: { key: 'wisp', name: 'Shadow Wisp', move: 3, rangeMin: 1, rangeMax: 1, dmg: 3, hp: 6, colour: '#a78bfa', dark: '#6d28d9', glyph: 'wisp' },
  stalker: { key: 'stalker', name: 'Gloom Stalker', move: 4, rangeMin: 1, rangeMax: 2, dmg: 4, hp: 8, colour: '#c084fc', dark: '#7e22ce', glyph: 'stalker' },
  brute: { key: 'brute', name: 'Shade Brute', move: 2, rangeMin: 1, rangeMax: 1, dmg: 6, hp: 14, colour: '#8b5cf6', dark: '#4c1d95', glyph: 'brute' },
};

export const ENEMY_ROSTER = [
  { cls: 'wisp', name: 'Wisp', x: 2, y: 1 },
  { cls: 'wisp', name: 'Wisp', x: 5, y: 0 },
  { cls: 'wisp', name: 'Wisp', x: 8, y: 1 },
  { cls: 'stalker', name: 'Stalker', x: 7, y: 2 },
  { cls: 'brute', name: 'Brute', x: 4, y: 1 },
];

export const BASE_HIT = 90;
export const FOREST_HIT_PENALTY = 15;
export const HIGH_GROUND_HIT_BONUS = 10;
export const HIGH_GROUND_DMG_BONUS = 2;
export const HIT_CAP = 95;
export const HIT_FLOOR = 50;
export const LANTERN_HEAL = 1;
export const ARMOUR_REDUCTION = 1;

export const COLOURS = {
  bg: '#120e1e',
  panel: '#1d1730',
  panelEdge: '#3a2f5e',
  text: '#f5edd8',
  muted: '#b8aed4',
  gold: '#f4b942',
  violet: '#a78bfa',
  moveTile: 'rgba(80,160,255,0.45)',
  attackTile: 'rgba(255,80,80,0.45)',
  cursor: '#ffe066',
  endTurn: '#f4b942',
};
