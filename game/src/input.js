// Ember Wardens — input: mouse click/hover mapping to tiles, keyboard handling.
import { BOARD_X, BOARD_Y, TILE, GRID_W, GRID_H } from './config.js';

export function tileFromPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) return null;
  return { x, y };
}

export function pixelFromTile(x, y) {
  return { x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 };
}

// Keyboard cursor state: which tile the keyboard cursor sits on.
export function makeCursor() {
  return { x: 4, y: 6, visible: false };
}

export function moveCursor(cursor, dx, dy) {
  cursor.x = Math.max(0, Math.min(GRID_W - 1, cursor.x + dx));
  cursor.y = Math.max(0, Math.min(GRID_H - 1, cursor.y + dy));
  cursor.visible = true;
}

// Normalise a key event to a game action name, or null.
export function keyAction(code) {
  switch (code) {
    case 'ArrowUp':
    case 'KeyW': return 'up';
    case 'ArrowDown':
    case 'KeyS': return 'down';
    case 'ArrowLeft':
    case 'KeyA': return 'left';
    case 'ArrowRight':
    case 'KeyD': return 'right';
    case 'Enter':
    case 'NumpadEnter': return 'confirm';
    case 'Escape': return 'cancel';
    case 'Tab': return 'cycle';
    case 'Space': return 'endturn';
    case 'KeyR': return 'restart';
    case 'Digit1': return 'select1';
    case 'Digit2': return 'select2';
    case 'Digit3': return 'select3';
    case 'Digit4': return 'select4';
    default: return null;
  }
}
