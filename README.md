# Ember Wardens

Lantern wardens defend the Ember Grove against the shadow wisps — a complete turn-based tactics game on a 10×8 night grove.

[![Ember Wardens — best turn-based tactics game](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Dimas-kusnawa/ember-wardens-tactics/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Dimas-kusnawa/ember-wardens-tactics/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

## How to play

Defeat all 5 shadow creatures before they overwhelm your 4 wardens. Each warden moves once and attacks once per round, in any order. Then the shadows move. End your turn beside the Ember Lantern to heal +1 HP.

**Mouse:** click a warden to select it, click a blue tile to move, click a red-ringed enemy to attack, click END TURN (or Space) to end your round.

**Keyboard:** WASD / arrow keys move the cursor, Enter selects / confirms, Esc cancels, Tab cycles wardens, 1–4 selects a warden, Space ends the turn, R restarts.

Hover an enemy in attack range to see a damage preview: predicted damage, hit chance, and exactly why (forest cover, high ground, armour).

## Roster

| Warden | Weapon | Move | Range | Dmg | HP | Trait |
| --- | --- | --- | --- | --- | --- | --- |
| Sera — Blade Warden | Ember Sword | 4 | 1 | 5 | 12 | Fastest warden |
| Ivo — Longbow Warden | Grove Longbow | 3 | 2–3 | 4 | 9 | Cannot attack adjacent |
| Mira — Lantern Mage | Lantern Staff | 3 | 2 | 4 | 8 | Ignores forest cover |
| Bram — Shieldbearer | Tower Shield | 3 | 1 | 3 | 16 | Armour: takes −1 damage |

**Enemies:** 3 Shadow Wisps (move 3, range 1, dmg 3, HP 6), 1 Gloom Stalker (move 4, range 2, dmg 4, HP 8), 1 Shade Brute (move 2, range 1, dmg 6, HP 14).

## Terrain rules

- **Meadow** — normal ground, costs 1 move.
- **Old Forest** — costs 2 move; attacks against a unit inside suffer −15% hit (Lantern Mage ignores this).
- **High Rock** — attacks from high ground deal +2 damage and +10% hit.
- **Shallow River** — costs 2 move.
- **Ember Lantern** (centre) — a warden ending its turn adjacent heals +1 HP.

Hit chance: base 90%, forest −15%, high ground +10%, capped at 95%. Rolls use a seeded RNG (`?seed=`), so every game with the same seed plays the same hits.

## Run it

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) — no build step, no network requests, no sound files. Screenshots: `?shot=start`, `?shot=play`, `?shot=play2`, `?shot=victory` (each with `&seed=1`).
