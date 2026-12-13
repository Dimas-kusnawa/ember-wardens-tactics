// Ember Wardens — units: factories, damage and hit-chance math with reasons.
import { WARDEN_CLASSES, ENEMY_CLASSES, BASE_HIT, FOREST_HIT_PENALTY, HIGH_GROUND_HIT_BONUS, HIGH_GROUND_DMG_BONUS, HIT_CAP, HIT_FLOOR, ARMOUR_REDUCTION } from './config.js';
import { forestCover, highGroundBonus, chebyshev } from './grid.js';

let nextId = 1;

export function makeWarden(rosterEntry) {
  const cls = WARDEN_CLASSES[rosterEntry.cls];
  return {
    id: nextId++,
    side: 'warden',
    cls: cls.key,
    className: cls.name,
    name: rosterEntry.name,
    weapon: cls.weapon,
    x: rosterEntry.x,
    y: rosterEntry.y,
    hp: cls.hp,
    maxHp: cls.hp,
    move: cls.move,
    rangeMin: cls.rangeMin,
    rangeMax: cls.rangeMax,
    dmg: cls.dmg,
    colour: cls.colour,
    dark: cls.dark,
    glyph: cls.glyph,
    armour: cls.key === 'shield',
    ignoresForest: cls.key === 'mage',
    moved: false,
    attacked: false,
    alive: true,
  };
}

export function makeEnemy(rosterEntry) {
  const cls = ENEMY_CLASSES[rosterEntry.cls];
  return {
    id: nextId++,
    side: 'enemy',
    cls: cls.key,
    className: cls.name,
    name: rosterEntry.name,
    weapon: cls.key === 'wisp' ? 'Shadow Touch' : cls.key === 'stalker' ? 'Gloom Claws' : 'Shade Slam',
    x: rosterEntry.x,
    y: rosterEntry.y,
    hp: cls.hp,
    maxHp: cls.hp,
    move: cls.move,
    rangeMin: cls.rangeMin,
    rangeMax: cls.rangeMax,
    dmg: cls.dmg,
    colour: cls.colour,
    dark: cls.dark,
    glyph: cls.glyph,
    armour: false,
    ignoresForest: false,
    moved: false,
    attacked: false,
    alive: true,
  };
}

export function resetUnitIdCounter() {
  nextId = 1;
}

export function canAttack(attacker, target) {
  if (!attacker.alive || !target.alive || attacker.attacked) return false;
  const d = chebyshev(attacker.x, attacker.y, target.x, target.y);
  return d >= attacker.rangeMin && d <= attacker.rangeMax;
}

// Hit chance with a human-readable breakdown. Returns { chance, reasons[] }.
export function computeHitChance(attacker, target) {
  let chance = BASE_HIT;
  const reasons = [`Base ${BASE_HIT}%`];
  if (forestCover(target.x, target.y) && !attacker.ignoresForest) {
    chance -= FOREST_HIT_PENALTY;
    reasons.push(`Forest cover -${FOREST_HIT_PENALTY}%`);
  } else if (forestCover(target.x, target.y) && attacker.ignoresForest) {
    reasons.push('Forest cover ignored (Lantern Mage)');
  }
  if (highGroundBonus(attacker.x, attacker.y)) {
    chance += HIGH_GROUND_HIT_BONUS;
    reasons.push(`High ground +${HIGH_GROUND_HIT_BONUS}%`);
  }
  chance = Math.max(HIT_FLOOR, Math.min(HIT_CAP, chance));
  return { chance, reasons };
}

// Predicted damage with modifiers listed. Returns { damage, reasons[] }.
export function computeDamagePreview(attacker, target) {
  let damage = attacker.dmg;
  const reasons = [`${attacker.weapon} ${attacker.dmg}`];
  if (highGroundBonus(attacker.x, attacker.y)) {
    damage += HIGH_GROUND_DMG_BONUS;
    reasons.push(`High ground +${HIGH_GROUND_DMG_BONUS}`);
  }
  if (target.armour) {
    damage = Math.max(1, damage - ARMOUR_REDUCTION);
    reasons.push(`Shield armour -${ARMOUR_REDUCTION}`);
  }
  return { damage, reasons };
}

// Resolve one attack. rng() in [0,1). Returns { hit, damage, roll, chance, reasons }.
export function resolveAttack(attacker, target, rng) {
  const { chance, reasons } = computeHitChance(attacker, target);
  const roll = Math.floor(rng() * 100) + 1;
  const hit = roll <= chance;
  let damage = 0;
  let dmgReasons = [];
  if (hit) {
    const preview = computeDamagePreview(attacker, target);
    damage = preview.damage;
    dmgReasons = preview.reasons;
    target.hp = Math.max(0, target.hp - damage);
    if (target.hp === 0) target.alive = false;
  }
  attacker.attacked = true;
  return { hit, damage, roll, chance, reasons, dmgReasons };
}

export function applyDamage(target, amount) {
  const dealt = Math.max(1, amount - (target.armour ? ARMOUR_REDUCTION : 0));
  target.hp = Math.max(0, target.hp - dealt);
  if (target.hp === 0) target.alive = false;
  return dealt;
}
