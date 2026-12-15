# Twinlight Atelier

A spot-the-difference game about two paintings and the quiet lies between
them. Six hand-drawn procedural scenes hang on the atelier wall — a harbor at
dawn, a cozy kitchen, a forest camp, a rooftop garden, a coral reef and a
winter market — each beside its twin, each twin hiding seven to eleven small
differences: a sun wearing a cloud hat, an owl that closed its eyes, a
pigeon that lost its top hat, a treasure chest that opened itself.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server. The game is plain static files
with no build step and no network requests: `game/index.html`, its stylesheet
and its ES modules under `game/src/`. Every painting is drawn in code on
canvas — no images, no fonts, no libraries.

- **Mouse / touch** — click a difference on *either* painting; the ring
  marker appears on both, and the counter of differences left ticks down.
- **Keyboard** — arrows / WASD move the loupe, Enter marks, Tab switches
  painting, H spends a hint, P pauses, R restarts, M opens the scene wall.
- Wrong guesses cost **five seconds** and break your streak. Consecutive
  finds raise the multiplier up to ×5 (100 points each, times the streak).
- Three **hints** per scene ring one unfound difference in gold (−50 each).
- Beat the clock to bank a time bonus; finish clean and fast for **three
  stars**. Stars and best scores per scene are kept in `localStorage`.

## How it is built

`game/src/scenes.js` holds a tiny drawing vocabulary (clouds, pines, cats,
stars…) and the six paintings. Each scene draws itself twice: once plain and
once with a set of active difference ids, so a difference is a small honest
change inside the drawing code — a colour, a missing bird, an open lid — and
its marker coordinates live in the same registry, so they can never drift
apart. `game/src/main.js` is the game around the paintings: HUD, pips,
streaks, hints, the loupe, synthesized WebAudio chimes, particles, the scene
wall with live canvas thumbnails, and `?shot=` scenes used for the
screenshots in `screenshots/` (real renders of the game's own code).

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with the vendored make.fun
library (`MAKEFUN_OUTPUT_DIR` stands in for `/output` outside the grader).
