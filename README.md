# Emberfall Tactics — 6 Missions · 12 Classes · 36 Abilities · 4 Factions

[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/maulanaf85-hub/emberfall-tactics/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/maulanaf85-hub/emberfall-tactics/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics campaign that runs offline in a desktop browser from static files — no build step, no network, no assets to download. Command six heroes of the Ember Covenant against the Cinder Horde, the Thornwild Court and the Void Choir.

![Mid-battle at Emberfall Crossing: move range, attack range, forecast and turn order](screenshots/1-cover-battle.jpg)

## What's inside

- **6 hand-built missions** on 16×11 grids — rout the enemy or seize the Sun Shrine, with star ratings, par rounds and campaign unlocks saved locally.
- **12 unit classes** (6 heroes, 6 enemy classes), each with a distinct silhouette, weapon and role: Dawnblade Knight, Longbow Ranger, Ember Sage, Tide Cleric, Shade Rogue, Storm Lancer, Cinder Brute, Thorn Stalker, Void Hexer, Iron Revenant, Ash Archer, Plague Acolyte.
- **36 abilities** — area meteors, chain lightning, teleports, heals, shields, drains, stuns — with AP costs, ranges, cooldowns and damage previews that explain every modifier.
- **12 terrain types**: forest and ruin cover, ridges and peaks with height, deep water, shallows, bridges, lava that burns, obsidian walls that block line of sight.
- **Real tactics**: initiative turn order by speed, Dijkstra move ranges with terrain costs, flanking (+15% hit, +20% crit), 8 status effects (burn, poison, slow, freeze, stun, weaken, haste, regen), shields, and an enemy AI that scores every reachable tile × ability × target with the same combat forecast the player sees — it focuses wounded supports, heals its own, takes cover and high ground, and avoids lava.
- **Feel**: attack lunges and projectiles, particles, floating damage, screen shake, battle log that says why a shot missed, and fully procedural WebAudio sound (sword, bow, magic, drums) with no audio files.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

**Controls** — mouse + keyboard: click a blue tile to move, click a foe in red range to attack, keys `1–3` select abilities, `SPACE` ends the turn, `TAB` inspects heroes, arrows/`WASD` aim, `ENTER` confirms, `H` help, `M` mute, `R` restart, `C` campaign map.

## Layout

- `game/` — the offline game: `index.html`, `style.css`, and ES modules split by job (`src/config.js` data tables, `src/maps.js` missions, `src/pathfinding.js`, `src/combat.js`, `src/enemy-ai.js`, `src/render.js`, `src/audio.js`, `src/main.js`).
- `screenshots/` — four real browser renders of the game.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
