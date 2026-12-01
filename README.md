# Wick & Wind

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Aritoys89/wick-and-wind/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Aritoys89/wick-and-wind/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for [make.fun's best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

**Wick & Wind — keep the last candle alive.** You are the flame of the last candle
in a darkening room. Catch the gold embers falling from above to feed your light,
dodge the blue rain that would snuff you out, and ride the gusts that shove you
sideways. Your light *is* your life: the flame burns down every second, and as it
shrinks the room itself goes dark around you. At zero, a wick is spent — you have
three. Wax pools regrow your flame, moths pay a fat bonus (and steal your embers),
and a raindrop dodged by a hair pays a CLOSE! bonus for the risk.

- Move with the **mouse** or **arrow keys / WASD** — Space or click lights the wick, **R** relights instantly, **M** mutes
- Score at the top, wicks in the top-left corner, wave number top-right, game over shows the final score
- Waves escalate every 25 seconds: faster rain, more embers, stronger gusts
- All art is drawn in code and all sounds are synthesized with WebAudio — no assets, no network, plays offline

## Play it

Serve `game/` from any static host and open `index.html`, or locally:

```
node serve.ts
```

then open http://localhost:8080 in a desktop browser.

## Screenshots

The four shots in `screenshots/` are real renders of the game, staged by the
built-in screenshot mode (`?shot=cover|play|twist|over&seed=7`, see `shots.json`):
the title over a live scene, peak action with a combo running, the twist — a flame
nearly out, its circle of light shrunk to almost nothing — and the game-over screen
with the final score.

## Structure

- `game/index.html` — the page
- `game/src/config.js` — tuning constants and the palette
- `game/src/random.js` — the seeded RNG
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sounds
- `game/src/world.js` — the simulation: flame, embers, rain, gusts, waves, scoring
- `game/src/render.js` — the canvas drawing, the darkness, the HUD and the screens
- `game/src/shots.js` — deterministic screenshot staging with an autopilot
- `game/src/main.js` — the loop and the screens
- `main.ts` — the entry program that hands the game in
