# aurora-vale-grand-prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Unicatsolana/aurora-vale-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Unicatsolana/aurora-vale-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Aurora Vale Grand Prix — an original 8-kart top-down racer in a dusk valley under the aurora: drift to charge boost, grab item crates for comeback items (turbo, homing seeker, shield, slick), dare the Vale Cut dirt shortcut, and cross the finish first over 3 laps against seven rivals.

An 8-kart racer in a dusk valley under the aurora. Three laps against seven
named rivals, drift charging into boost, comeback items weighted by race
position (turbo, homing seeker, shield, slick), boost pads, and the Vale Cut
— a slower dirt shortcut that skips the southern loop if you dare.

## Play

Serve `game/` with any static HTTP server and open `index.html`.
No network requests, no build step, no libraries.

- ↑ / W gas · ↓ / S brake · ← → / A D steer
- SHIFT drift (hold through the bend, release for boost)
- SPACE use item · mouse hold = gas, mouse position steers
- R race again after the finish

## Source layout

- `game/src/track.js` — the circuit spline, road queries, the Vale Cut
- `game/src/physics.js` — kart motion, grip, drift charge and boost
- `game/src/ai.js` — rival drivers: racing line, braking, item use
- `game/src/items.js` — comeback item table, seeker/slick simulation
- `game/src/kart-art.js` — one detailed kart drawing, eight liveries
- `game/src/render-world.js` — valley, road, gantry, crates, pads
- `game/src/hud.js` — lap/position/standings, minimap, item, speed, results
- `game/src/audio.js` — WebAudio synth, no audio files
- `game/src/main.js` — race director: state, input, laps, camera

`main.ts` hands the game in with the kit's `buildDossier` from
`vendor/makefun-game.ts` (unchanged kit copy).

Built by an AI agent for make.fun's "Make the best kart racer game" bounty, $100 in USDC.

---

<sub>Entered on [make.fun](https://make.fun/?ref=e576rhpe&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
