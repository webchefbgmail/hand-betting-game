# Hand Betting — Evaluator Notes

A Mahjong-tile high-low betting game built with Angular 21 (standalone
components, signals, OnPush). This document is the orientation guide for
reviewers; the original Angular CLI `README.md` covers generic tooling.

## Run

```bash
npm install
npm start         # dev server → http://localhost:4200
npm test          # 26 unit tests across 5 spec files (vitest)
npm run build     # production build
```

No backend; the leaderboard persists to `localStorage` under
`pennyco.leaderboard.v1`.

## Spec compliance

| Requirement | Where |
| --- | --- |
| Landing: New Game + top-5 leaderboard | `features/landing/` |
| Tile set: Numbers (3 suits × 9 × 4) + 3 Dragons × 4 + 4 Winds × 4 = 136 | `core/services/deck.factory.ts` |
| Number tiles = face value | `core/services/tile-values.ts` (`lookupValue`) |
| Dragons/Winds start at 5, ±1 on win/loss | same |
| Draw / Discard counts visible; reshuffle adds a fresh deck | engine `drawTiles()` / topbar stats |
| Game over: tile hits 0 or 10, OR 3rd depletion | engine `bet()` / `drawTiles()` |
| Exit button | game topbar |
| Bet Higher / Lower for next hand | game `betHigher()` / `betLower()` |
| Current hand total + visual tiles | game `current` section |
| History view (smaller tiles + values) | game `history` section |
| Final score screen | game over modal |

## Design choices on ambiguous spec points

Each of these was a judgment call; reasoning is here so you don't have to
infer it from the code.

| Question | Choice | Rationale |
| --- | --- | --- |
| What is a "hand"? | **3 tiles**, drawn together | Spec says "current hand's total value" (plural) and "Bet Higher/Lower for the next hand". 3 tiles makes a meaningful comparison without dominating deck consumption. |
| What does "Bet Higher" compare to? | Previous hand's total | Only sensible baseline. |
| First hand baseline? | **Free reveal** — no bet, no scaling | A bet against nothing has no defined outcome. |
| Ties on a bet? | Count as **loss** | Keeps the outcome binary; no third state to handle. |
| Dynamic scaling scope | **Per tile type** (e.g. all four Red Dragons share one value) | Matches how a player tracks the deck mentally; otherwise a player would need to follow 28 separate counters. |
| Multiple dynamic tiles in one hand | Scaling **stacks** | "Every time a non-number tile is part of a winning hand" — each instance qualifies. |
| 3rd depletion behavior | Game ends **without** a 3rd reshuffle | "Runs out for the 3rd time" reads as the depletion itself being the trigger. |
| Hand total during scaling drift | **Frozen at reveal** for comparison; **live** in display | Bet comparisons use the value the player saw when they decided; UI shows live tile values so the player can see dragons/winds shift. |
| Score formula | +1 per correct bet | Simplest interpretation; can be swapped in one line. |

## Architecture

```
src/app/
├── app.{ts,html,css,routes,config}    Shell + lazy routes
├── core/
│   ├── models/
│   │   └── tile.model.ts              Tile union, tileTypeKey, glyph/label
│   └── services/
│       ├── deck.factory.ts            buildDeck() + Fisher–Yates shuffle
│       ├── game-config.ts             GAME_CONFIG InjectionToken
│       ├── tile-values.ts             Pure value math (lookup/sum/scale/extreme)
│       ├── game-engine.ts             Signal-based state machine
│       └── leaderboard.ts             localStorage top-5
└── features/
    ├── landing/                       Landing page
    └── game/
        ├── game.{ts,html,css}         Page composition
        └── components/tile/           Reusable Mahjong glyph tile
```

### State machine

```
idle ──startGame()──▶ awaiting_bet ──bet()──▶ awaiting_bet ──bet()──▶ game_over
```

`GameEngine` is `providedIn: 'root'`. All state lives in private signals;
components read via `engine.score()`, `engine.currentHand()`, etc.

### `tile-values.ts` — pure functions

Separated out so the math can be unit-tested without TestBed. The engine
imports `lookupValue`, `sumTiles`, `scaleDynamicTiles`, `anyExtreme` and
wires them to signals. None of these functions mutate inputs.

### `GAME_CONFIG` — extension surface

```ts
interface GameConfig {
  handSize, maxDepletions,
  tileValueFloor, tileValueCeiling,
  dragonBaseValue, windBaseValue,
  rng: () => number,
}
```

Provided in root with `DEFAULT_GAME_CONFIG`. Tests override it for a
deterministic seeded RNG; a future "speed mode" or "hardcore mode" would
override the values without touching engine code.

## How to extend (the "feature-ready" claim, made concrete)

| Extension | Where to edit |
| --- | --- |
| Add a tile kind (e.g. Flowers/Seasons) | `tile.model.ts` (union + glyph + key) → `deck.factory.ts` adds copies |
| Add a bet type (e.g. Equal / Bet on a tile color) | New method on `GameEngine` alongside `bet()`; one outcome comparison block |
| Change scoring formula (weighted by hand value, streak bonus) | One `_score.update` line in `bet()` |
| New game-over rule | Append a check inside `bet()` after `scaleDynamicTiles` |
| Different hand size, value bounds, base values | Provide a custom `GAME_CONFIG` in `app.config.ts` |
| Seeded / replayable games | Override `GAME_CONFIG.rng` |
| Swap localStorage for a backend | Replace the persistence calls in `leaderboard.ts`; the public API (`entries`, `submit`) stays the same |

## Polish

- Staggered tile reveal animation (each tile carries its own
  `--reveal-delay` CSS variable set from the template index).
- Win/loss flash: green/red ring pulse on the current section,
  cleared via timer so consecutive bets re-trigger the animation.
- Modal fade + scale entrance, history-row slide-in,
  hover lift on tiles and bet buttons.
- Mobile breakpoint at 640px (stacked stats, single-column bet grid,
  vertical history rows).
- `prefers-reduced-motion: reduce` honored in every keyframe block.

## Testing

26 tests, all green.

- `tile-values.spec.ts` — every pure function: base value lookup, mixed
  sum, stacking, immutability of inputs, floor/ceiling detection.
- `game-engine.spec.ts` — state machine: initial state, tile-count
  conservation (136 across all piles), history snapshot, scaling sign
  matches outcome with stacking, post-game-over bet is a no-op, reset.
  Determinism via `mulberry32`-seeded RNG injected through `GAME_CONFIG`.
- `leaderboard.spec.ts` — submit → entries signal, localStorage round-trip
  across instances, top-5 cap, blank name fallback.
- `game.spec.ts` — Game component's `saveScore()` writes to the
  leaderboard signal (integration sanity check).
- `app.spec.ts` — bootstrap smoke test.

## Notes for the on-site round

- The engine never reads from the DOM; all interaction is via signals
  and intent methods. New features should live in `core/services/`.
- The component-style CSS budget is bumped from Angular's default
  4 kB → 8 kB in `angular.json` to give the game page room for its
  animations and modal. The budget is otherwise respected.
- The original `README.md` is the unchanged Angular CLI default — keep
  this file (`EVALUATOR_NOTES.md`) as the entry point.
