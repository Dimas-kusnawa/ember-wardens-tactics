// Ember Wardens — render: board, terrain, units, overlays, HUD, screens, combat text.
import { CANVAS_W, CANVAS_H, GRID_W, GRID_H, TILE, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, TERRAIN, COLOURS, WARDEN_ROSTER } from './config.js';
import { terrainAt, terrainDef, chebyshev } from './grid.js';

const PANEL_X = 712;
const PANEL_W = 528;
const END_TURN = { x: PANEL_X, y: 556, w: PANEL_W, h: 52 };

export function endTurnRect() {
  return END_TURN;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tileCenter(x, y) {
  return { x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 };
}

export function drawBackground(ctx, t) {
  ctx.fillStyle = COLOURS.bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Faint stars / embers drifting in the night grove.
  ctx.save();
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173.3) % CANVAS_W;
    const sy = (i * 97.7) % 120;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillStyle = i % 3 === 0 ? `rgba(244,185,66,${0.5 * tw})` : `rgba(200,180,255,${0.35 * tw})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();
}

export function drawTerrain(ctx, t) {
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const def = terrainDef(x, y);
      const px = BOARD_X + x * TILE;
      const py = BOARD_Y + y * TILE;
      ctx.fillStyle = def.colour;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.strokeStyle = def.edge;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      const code = terrainAt(x, y);
      if (code === 'F') {
        ctx.fillStyle = '#1d5c2e';
        for (const [ox, oy] of [[16, 18], [40, 30], [28, 44]]) {
          ctx.beginPath();
          ctx.moveTo(px + ox, py + oy - 12);
          ctx.lineTo(px + ox - 9, py + oy + 8);
          ctx.lineTo(px + ox + 9, py + oy + 8);
          ctx.closePath();
          ctx.fill();
        }
      } else if (code === 'H') {
        ctx.fillStyle = '#8a8172';
        ctx.beginPath();
        ctx.moveTo(px + 10, py + 50);
        ctx.lineTo(px + 32, py + 16);
        ctx.lineTo(px + 54, py + 50);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#d8cfc0';
        ctx.beginPath();
        ctx.moveTo(px + 32, py + 16);
        ctx.lineTo(px + 40, py + 32);
        ctx.lineTo(px + 26, py + 32);
        ctx.closePath();
        ctx.fill();
      } else if (code === 'R') {
        ctx.strokeStyle = 'rgba(180,220,255,0.7)';
        ctx.lineWidth = 2;
        for (let wy = 16; wy < TILE; wy += 18) {
          ctx.beginPath();
          ctx.moveTo(px + 8, py + wy);
          ctx.quadraticCurveTo(px + 22, py + wy - 6, px + 36, py + wy);
          ctx.quadraticCurveTo(px + 50, py + wy + 6, px + 56, py + wy);
          ctx.stroke();
        }
      } else if (code === 'L') {
        const glow = 0.55 + 0.35 * Math.sin(t * 2.2);
        const grad = ctx.createRadialGradient(px + 32, py + 32, 4, px + 32, py + 32, 34);
        grad.addColorStop(0, `rgba(244,185,66,${glow})`);
        grad.addColorStop(1, 'rgba(244,185,66,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = '#3a2c10';
        ctx.fillRect(px + 26, py + 34, 12, 22);
        ctx.fillStyle = '#f4b942';
        ctx.beginPath();
        ctx.arc(px + 32, py + 26, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.arc(px + 32, py + 26, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Meadow tufts.
        ctx.strokeStyle = 'rgba(120,180,90,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 14, py + 46);
        ctx.lineTo(px + 14, py + 38);
        ctx.moveTo(px + 20, py + 48);
        ctx.lineTo(px + 22, py + 40);
        ctx.moveTo(px + 48, py + 20);
        ctx.lineTo(px + 48, py + 12);
        ctx.stroke();
      }
    }
  }
}

export function drawRangeOverlay(ctx, s) {
  const sel = s.selected;
  if (!sel || s.screen !== 'play') return;
  if (!sel.moved) {
    ctx.fillStyle = COLOURS.moveTile;
    for (const key of s.moveRange.keys()) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (!sel.attacked) {
    for (const tile of s.attackRange) {
      const enemy = s.enemies.find((e) => e.alive && e.x === tile.x && e.y === tile.y);
      if (enemy) {
        ctx.fillStyle = COLOURS.attackTile;
        ctx.fillRect(BOARD_X + tile.x * TILE + 2, BOARD_Y + tile.y * TILE + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = '#ff5a5a';
        ctx.lineWidth = 3;
        ctx.strokeRect(BOARD_X + tile.x * TILE + 3, BOARD_Y + tile.y * TILE + 3, TILE - 6, TILE - 6);
      }
    }
  }
}

function drawGlyph(ctx, unit, cx, cy, r) {
  ctx.save();
  ctx.strokeStyle = '#fff8e0';
  ctx.fillStyle = '#fff8e0';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (unit.glyph === 'sword') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy + r * 0.6);
    ctx.lineTo(cx + r * 0.6, cy - r * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.2, cy + r * 0.2);
    ctx.lineTo(cx + r * 0.2, cy - r * 0.2);
    ctx.stroke();
  } else if (unit.glyph === 'bow') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.8, -Math.PI * 0.6, Math.PI * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.7);
    ctx.lineTo(cx, cy + r * 0.7);
    ctx.stroke();
  } else if (unit.glyph === 'staff') {
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.8);
    ctx.lineTo(cx, cy - r * 0.7);
    ctx.stroke();
    ctx.fillStyle = '#f4b942';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.85, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.glyph === 'shield') {
    ctx.fillStyle = '#dfe9f5';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy - r * 0.6);
    ctx.lineTo(cx + r * 0.6, cy - r * 0.6);
    ctx.lineTo(cx + r * 0.6, cy + r * 0.2);
    ctx.quadraticCurveTo(cx + r * 0.6, cy + r * 0.8, cx, cy + r * 0.9);
    ctx.quadraticCurveTo(cx - r * 0.6, cy + r * 0.8, cx - r * 0.6, cy + r * 0.2);
    ctx.closePath();
    ctx.fill();
  } else if (unit.glyph === 'wisp') {
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, cy);
    ctx.lineTo(cx - r * 0.3, cy + r * 0.7);
    ctx.lineTo(cx, cy + r * 0.3);
    ctx.lineTo(cx + r * 0.3, cy + r * 0.7);
    ctx.lineTo(cx + r * 0.55, cy);
    ctx.closePath();
    ctx.fill();
  } else if (unit.glyph === 'stalker') {
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.9);
    ctx.lineTo(cx + r * 0.7, cy);
    ctx.lineTo(cx, cy + r * 0.9);
    ctx.lineTo(cx - r * 0.7, cy);
    ctx.closePath();
    ctx.fill();
  } else if (unit.glyph === 'brute') {
    ctx.fillStyle = '#ddd6fe';
    ctx.fillRect(cx - r * 0.7, cy - r * 0.6, r * 1.4, r * 1.3);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy - r * 0.6);
    ctx.lineTo(cx - r * 1.0, cy - r * 1.0);
    ctx.lineTo(cx - r * 0.4, cy - r * 0.6);
    ctx.moveTo(cx + r * 0.7, cy - r * 0.6);
    ctx.lineTo(cx + r * 1.0, cy - r * 1.0);
    ctx.lineTo(cx + r * 0.4, cy - r * 0.6);
    ctx.fill();
  }
  ctx.restore();
}

export function drawUnits(ctx, s, t) {
  for (const unit of [...s.wardens, ...s.enemies]) {
    if (!unit.alive) continue;
    const { x: cx, y: cy } = tileCenter(unit.x, unit.y);
    const bob = unit.side === 'enemy' ? Math.sin(t * 2 + unit.id) * 2 : 0;
    const r = unit.cls === 'brute' ? 24 : 20;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r + 2, r, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = unit.colour;
    ctx.strokeStyle = unit.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawGlyph(ctx, unit, cx, cy + bob, r * 0.75);
    // HP bar.
    const bw = 44;
    const bx = cx - bw / 2;
    const by = cy - r - 14;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(bx, by, bw, 7);
    ctx.fillStyle = unit.side === 'warden' ? '#4ade80' : '#c084fc';
    ctx.fillRect(bx + 1, by + 1, (bw - 2) * (unit.hp / unit.maxHp), 5);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${unit.hp}/${unit.maxHp}`, cx, by - 3);
    // Name.
    ctx.fillStyle = unit.side === 'warden' ? '#e6f7f4' : '#e9d5ff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(unit.name, cx, cy + r + 16);
    // Selected ring.
    if (s.selected === unit) {
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy + bob, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Acted marker.
    if (unit.side === 'warden' && unit.moved && unit.attacked) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy + bob, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('✓', cx, cy + bob + 6);
    }
  }
}

export function drawCursor(ctx, s) {
  const cur = s.cursor;
  if (!cur.visible || s.screen !== 'play') return;
  ctx.strokeStyle = COLOURS.cursor;
  ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X + cur.x * TILE + 2, BOARD_Y + cur.y * TILE + 2, TILE - 4, TILE - 4);
  if (s.hover) {
    ctx.strokeStyle = 'rgba(255,224,102,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + s.hover.x * TILE + 2, BOARD_Y + s.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
}

export function drawFloats(ctx, s) {
  ctx.textAlign = 'center';
  for (const f of s.floats) {
    const alpha = Math.max(0, Math.min(1, f.ttl / 0.9));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = f.colour;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}

function chip(ctx, x, y, w, h, unit, active) {
  ctx.fillStyle = active ? '#3a2f5e' : COLOURS.panel;
  ctx.strokeStyle = unit.side === 'warden' ? unit.colour : '#7e22ce';
  ctx.lineWidth = active ? 3 : 1.5;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = unit.alive ? COLOURS.text : '#777';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(unit.name, x + 10, y + 17);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '12px sans-serif';
  ctx.fillText(`${unit.hp}/${unit.maxHp}`, x + 10, y + 33);
  if (unit.side === 'warden' && unit.moved && unit.attacked) {
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('✓', x + w - 24, y + 24);
  }
}

export function drawHUD(ctx, s) {
  // Top bar.
  ctx.fillStyle = COLOURS.panel;
  ctx.fillRect(0, 0, CANVAS_W, 56);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🔥 EMBER WARDENS', 16, 36);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Defeat all shadow wisps — protect the Ember Lantern', CANVAS_W / 2, 35);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.muted;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`ROUND ${s.round}  •  ${s.phase === 'enemy' ? 'ENEMY TURN' : 'YOUR TURN'}`, CANVAS_W - 16, 35);
  // Turn order strip.
  ctx.fillStyle = '#171226';
  ctx.fillRect(0, 60, CANVAS_W, 56);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TURN ORDER', 16, 80);
  // Living-unit counts under the label; the play hint lives in the bottom bar.
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`Wardens ${s.wardens.filter((u) => u.alive).length}/4`, 16, 100);
  ctx.fillStyle = '#c084fc';
  ctx.fillText(`Shadows ${s.enemies.filter((u) => u.alive).length}/5`, 100, 100);
  const order = turnOrder(s);
  let cx = 220;
  for (const u of order) {
    chip(ctx, cx, 66, 96, 44, u, s.phase === 'enemy' ? u.side === 'enemy' : u.side === 'warden');
    cx += 104;
  }
  // Phase banner.
  if (s.phase === 'enemy') {
    ctx.fillStyle = 'rgba(60,20,90,0.92)';
    rr(ctx, BOARD_X + 150, BOARD_Y + 200, BOARD_W - 300, 64, 12);
    ctx.fill();
    ctx.strokeStyle = COLOURS.violet;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENEMY TURN', BOARD_X + BOARD_W / 2, BOARD_Y + 242);
  }
}

export function turnOrder(s) {
  const wardens = [...s.wardens].filter((u) => u.alive).sort((a, b) => b.move - a.move || a.name.localeCompare(b.name));
  const enemies = [...s.enemies].filter((u) => u.alive).sort((a, b) => b.move - a.move || a.name.localeCompare(b.name));
  return [...wardens, ...enemies];
}

export function drawSidePanel(ctx, s) {
  const x = PANEL_X;
  const w = PANEL_W;
  // Selected unit card.
  ctx.fillStyle = COLOURS.panel;
  rr(ctx, x, 128, w, 150, 10);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const sel = s.selected;
  ctx.textAlign = 'left';
  if (sel) {
    ctx.fillStyle = sel.colour;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`${sel.name} — ${sel.className}`, x + 16, 158);
    ctx.fillStyle = COLOURS.text;
    ctx.font = '15px sans-serif';
    ctx.fillText(`${sel.weapon}   •   HP ${sel.hp}/${sel.maxHp}   •   Move ${sel.move}   •   Range ${sel.rangeMin === sel.rangeMax ? sel.rangeMax : sel.rangeMin + '–' + sel.rangeMax}   •   Dmg ${sel.dmg}`, x + 16, 184);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x + 16, 196, w - 32, 12);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(x + 17, 197, (w - 34) * (sel.hp / sel.maxHp), 10);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '13px sans-serif';
    ctx.fillText(sel.moved ? '✓ Moved' : '• Can move', x + 16, 232);
    ctx.fillText(sel.attacked ? '✓ Attacked' : '• Can attack', x + 140, 232);
    ctx.fillStyle = '#f4b942';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Lantern heal: +1 HP if you end your turn beside the Ember Lantern.', x + 16, 262);
  } else {
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('No warden selected', x + 16, 158);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '15px sans-serif';
    ctx.fillText('Click a warden (or press 1–4) to see its moves.', x + 16, 186);
    ctx.fillText('Blue tiles: move. Red ring: attackable enemy.', x + 16, 210);
  }
  // Damage preview.
  ctx.fillStyle = s.preview ? '#2a1a3a' : COLOURS.panel;
  rr(ctx, x, 292, w, 150, 10);
  ctx.fill();
  ctx.strokeStyle = s.preview ? '#a78bfa' : COLOURS.panelEdge;
  ctx.lineWidth = s.preview ? 2.5 : 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  if (s.preview) {
    const p = s.preview;
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('⚔ DAMAGE PREVIEW', x + 16, 320);
    ctx.fillStyle = COLOURS.text;
    ctx.font = '16px sans-serif';
    ctx.fillText(`${p.attacker.name} (${p.attacker.weapon})  →  ${p.target.name} (${p.target.className})`, x + 16, 346);
    ctx.fillStyle = '#f4b942';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Damage ${p.damage}   •   Hit ${p.chance}%`, x + 16, 376);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '14px sans-serif';
    ctx.fillText(p.reasons.join('  •  '), x + 16, 400);
    ctx.fillStyle = '#ff8a8a';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Click the enemy to attack!', x + 16, 426);
  } else {
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('⚔ DAMAGE PREVIEW', x + 16, 320);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '15px sans-serif';
    ctx.fillText('Hover an enemy in attack range to see', x + 16, 348);
    ctx.fillText('predicted damage and hit chance.', x + 16, 370);
    ctx.fillText('Base 90% • Forest −15% • High ground +10%', x + 16, 398);
    ctx.fillText('(Lantern Mage ignores forest cover.)', x + 16, 420);
  }
  // Combat log.
  ctx.fillStyle = COLOURS.panel;
  rr(ctx, x, 456, w, 88, 10);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('COMBAT LOG', x + 16, 476);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '13px sans-serif';
  const lines = s.log.slice(-3);
  lines.forEach((line, i) => ctx.fillText(line.slice(0, 72), x + 16, 498 + i * 18));
  // End Turn button.
  ctx.fillStyle = s.phase === 'enemy' ? '#555' : COLOURS.endTurn;
  rr(ctx, END_TURN.x, END_TURN.y, END_TURN.w, END_TURN.h, 10);
  ctx.fill();
  ctx.fillStyle = '#241a05';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.phase === 'enemy' ? 'ENEMY TURN…' : 'END TURN  [Space]', END_TURN.x + END_TURN.w / 2, END_TURN.y + 34);
  ctx.textAlign = 'left';
  // Bottom help bar.
  ctx.fillStyle = '#171226';
  ctx.fillRect(0, 656, CANVAS_W, 144);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '14px sans-serif';
  ctx.fillText('TERRAIN:  🌲 Old Forest — 2 move, −15% hit inside  •  ⛰ High Rock — +2 dmg & +10% hit  •  🌊 Shallow River — 2 move  •  🔥 Ember Lantern — +1 HP beside it', 16, 686);
  ctx.fillText('CONTROLS:  Click warden to select  •  Click a blue tile to move  •  Click a red-ringed enemy to attack  •  Tab cycles wardens  •  1–4 selects a warden  •  Space ends turn  •  Esc cancels  •  R restarts', 16, 712);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Wardens standing: ${s.wardens.filter((u) => u.alive).length}/4    •    Shadows left: ${s.enemies.filter((u) => u.alive).length}/5    •    Damage dealt: ${s.damageDealt}    •    Wisps banished: ${s.kills}`, 16, 742);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '13px sans-serif';
  ctx.fillText(s.hint || '', 16, 770);
}

export function drawTitleScreen(ctx, s, t) {
  drawBackground(ctx, t);
  drawTerrain(ctx, t);
  ctx.fillStyle = 'rgba(10,6,20,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('🔥 EMBER WARDENS', CANVAS_W / 2, 130);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Lantern wardens defend the Ember Grove against the shadow wisps.', CANVAS_W / 2, 172);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '17px sans-serif';
  ctx.fillText('Objective: defeat all 5 shadow creatures — and protect the Ember Lantern in the heart of the grove.', CANVAS_W / 2, 202);
  // Roster cards.
  const cardW = 280;
  const gap = 20;
  const totalW = 4 * cardW + 3 * gap;
  let cx = (CANVAS_W - totalW) / 2;
  for (const entry of WARDEN_ROSTER) {
    const cls = entry.cls === 'blade' ? { colour: '#2ec4b6', name: 'Blade Warden', weapon: 'Ember Sword', move: 4, range: '1', dmg: 5, hp: 12 }
      : entry.cls === 'bow' ? { colour: '#7ec850', name: 'Longbow Warden', weapon: 'Grove Longbow', move: 3, range: '2–3', dmg: 4, hp: 9 }
      : entry.cls === 'mage' ? { colour: '#f4b942', name: 'Lantern Mage', weapon: 'Lantern Staff', move: 3, range: '2', dmg: 4, hp: 8 }
      : { colour: '#6aa8d8', name: 'Shieldbearer', weapon: 'Tower Shield', move: 3, range: '1', dmg: 3, hp: 16 };
    ctx.fillStyle = COLOURS.panel;
    rr(ctx, cx, 240, cardW, 220, 12);
    ctx.fill();
    ctx.strokeStyle = cls.colour;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = cls.colour;
    ctx.beginPath();
    ctx.arc(cx + cardW / 2, 292, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(entry.name, cx + cardW / 2, 350);
    ctx.fillStyle = COLOURS.text;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(cls.name, cx + cardW / 2, 364);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '15px sans-serif';
    ctx.fillText(cls.weapon, cx + cardW / 2, 392);
    ctx.fillText(`Move ${cls.move}  •  Range ${cls.range}  •  Dmg ${cls.dmg}  •  HP ${cls.hp}`, cx + cardW / 2, 420);
    ctx.fillText(entry.cls === 'mage' ? 'Ignores forest cover' : entry.cls === 'shield' ? 'Armour: −1 damage taken' : entry.cls === 'bow' ? 'Cannot attack adjacent' : 'Fastest warden', cx + cardW / 2, 444);
    cx += cardW + gap;
  }
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('CLICK TO BEGIN  •  or press Enter', CANVAS_W / 2, 540);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '15px sans-serif';
  ctx.fillText('Mouse: click a warden, a blue tile to move, a red-ringed enemy to attack.  Keys: WASD/arrows move the cursor, Enter confirms, Tab cycles, Space ends turn, R restarts.', CANVAS_W / 2, 580);
  ctx.fillText('Terrain matters: forest hides, high rock empowers, the river slows, the lantern heals.', CANVAS_W / 2, 606);
  ctx.fillText('A complete turn-based tactics game — 4 wardens vs 5 shadows on a 10×8 grove. No network, no sound, just tactics.', CANVAS_W / 2, 640);
}

export function drawEndScreen(ctx, s, victory) {
  ctx.fillStyle = victory ? 'rgba(12,28,8,0.93)' : 'rgba(32,6,16,0.93)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = victory ? '#4ade80' : '#ff8a8a';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(victory ? '🏆 VICTORY!' : '💀 DEFEAT', CANVAS_W / 2, 260);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(victory ? 'Every shadow wisp is banished. The Ember Lantern burns bright again.' : 'The wardens have fallen. The grove fades into shadow…', CANVAS_W / 2, 310);
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '20px sans-serif';
  ctx.fillText(`Rounds played: ${s.round}    •    Wardens standing: ${s.wardens.filter((u) => u.alive).length}/4    •    Damage dealt: ${s.damageDealt}    •    Wisps banished: ${s.kills}/5`, CANVAS_W / 2, 380);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press R or click to play again', CANVAS_W / 2, 460);
}

export function drawBoard(ctx, s, t) {
  drawBackground(ctx, t);
  drawTerrain(ctx, t);
  drawRangeOverlay(ctx, s);
  drawUnits(ctx, s, t);
  drawCursor(ctx, s);
  drawFloats(ctx, s);
  drawHUD(ctx, s);
  drawSidePanel(ctx, s);
}
