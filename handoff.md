# Handoff: Football + AI Visualization App (MVP)

## Project concept

A web app that connects football data with AI workflows. The interface is a **split view**: a chat panel (ChatGPT/Claude-style) on one side, and a **live football pitch visualization** on the other. The user asks questions in natural language; the AI parses intent, the app filters/analyzes match data, and the pitch renders the matching visualization.

The product's identity and "wow" feature is **goal-causation analysis** — answering questions like *"what caused losing the ball before the 3:2 goal?"* with both a narrated explanation and a visual trace.

Stack is **not fixed** — the developer (TypeScript-oriented: Next.js, Zod, Vercel AI SDK, etc.) can adjust it. Keep recommendations conceptual rather than stack-specific. The one architectural principle agreed on: the pitch renderer should be a declarative component fed `(events, vizType, filters)`, and all viz types should reduce to a generic list of **marks** (point | line | arrow | zone) plus a styling map, over a `[0–120, 0–80]` coordinate space.

## Data source — decided

**StatsBomb Open Data** (`github.com/statsbomb/open-data`). Free, no auth, no rate limits (vendor the JSON files directly). Confirmed sufficient for the entire scope with no other data source required.

Structure:
- `competitions.json` — competition/season index; flags 360 availability.
- `matches/` — match metadata per competition/season.
- `events/` — ~3,400 events per match (passes, shots, carries, dribbles, pressures, duels, etc.).
- `lineups/` — player IDs, names, positions, shirt numbers.
- `three-sixty/` — freeze-frame player positions, **selected matches only**.

Key format facts:
- Coordinates on a standardized **120 × 80** pitch. `x: 0→120` (attacking direction), `y: 0→80` (width). Origin top-left.
- Events carry `location: [x,y]`; passes/carries also carry `pass.end_location` / `carry.end_location`.
- Shots include a precomputed `shot.statsbomb_xg` — no need to model xG yourself.
- Events carry `possession` and `possession_team` IDs, `under_pressure` flags, outcomes, timestamps, period.
- Coordinate caveat: heatmaps from event data show **event density, not true player position** — empty zones mean "no event," not "player absent." Be precise about this in UI copy.

Official Python package `statsbombpy` exists, but since the format is stable and documented (repo `doc/` directory), fetching raw JSON directly is fine for a TS stack.

## Viz types — decided (3 of them)

The developer selected these three (deliberately spanning team structure, team output, and individual detail):

1. **Team pass network** (team view)
   - Filter: `team_id`, period, completed passes only.
   - Nodes: per player, average location of their passes, sized by involvement. NOTE: average position drifts after substitutions — decide whether to compute until first sub / first half only.
   - Edges: completed passes per ordered (passer→recipient) pair, width = count; consider a threshold (e.g. ≥3) to reduce clutter.
   - Contract: `{ nodes: [{playerId, name, x, y, passCount}], edges: [{from, to, count}] }`

2. **Shot map with xG** (team view)
   - Filter: `team_id`, event type = Shot.
   - Per shot: location, `shot.statsbomb_xg`, outcome (goal/saved/off-target/blocked), player, body part, minute.
   - Render: marker sized by xG, colored by outcome. **xG surfaces on hover.**
   - Contract: `{ shots: [{playerId, name, x, y, xg, outcome, minute, bodyPart}] }`
   - This viz doubles as the **launcher** for the goal-causation workflow (click a goal → explain it).

3. **Player action map** (player view)
   - Filter: single `player_id`, all (or selected) event types.
   - **Different line types per action** (the defining feature here):
     - Pass → arrow (location → end_location); solid if completed, dashed if incomplete.
     - Carry → line (location → carry.end_location), distinct style (dotted / different color).
     - Shot → marker.
     - Dribble / duel / pressure / interception / tackle → distinct point glyphs.
   - Contract: `{ actions: [{type, x, y, endX?, endY?, outcome?}] }`; renderer owns the type→style map.

## Goal-causation workflow — the core feature

The analytically interesting part and the app's reason for existing. Pipeline:

- **Stage 0 — Intent parse (AI):** NL question → structured object, e.g. `{ task: 'explain_goal', target: { scoreline: '3-2' } }`. Classification + entity extraction only.
- **Stage 1 — Moment resolution (deterministic):** Walk the event stream tracking a running score (increment on `Shot` with `outcome == Goal`, plus own goals). Find the event where the score *became* 3-2. Pins an `event_index` + `possession_id`. Resolving by scoreline is more robust than by ordinal.
- **Stage 2 — Possession-chain reconstruction (deterministic):** The goal sits in possession `P` (scoring team). Walk backward to find where `P` began (the recovery/interception/duel-won). Its immediate predecessor in the stream is the **conceding team's ball loss** — the turnover. Capture event type (failed pass / miscontrol / dispossession / tackled), location, `under_pressure`, the player who lost it, the opponent who forced it. Collect the ordered chain turnover→goal.
- **Stage 3 — Feature assembly (deterministic):** Build a grounded fact bundle: turnover location + pitch zone, time elapsed turnover→goal, number of actions in the chain, under-pressure flag, key players.
- **Stage 4 — Narration (AI):** Turn the fact bundle into a readable explanation. **Discipline: narrate only facts present in the bundle — no invented tactical intent.** Grounding is critical for credibility.
- **Stage 5 — Visualization:** Two marks layers:
  1. **Sequence trace** — turnover→goal chain as a numbered, directional path (arrow primitive, order/time-colored); turnover highlighted as origin.
  2. **Freeze-frame snapshot** at the turnover instant (if 360 data exists for the match) — player positions showing *why* the ball was lost.

Architectural elegance to preserve: **Stages 1–3 are pure functions over the event array** — deterministic, testable, no model calls. The AI bookends the pipeline (parse at front, narrate at back). This separation is what makes the feature reliable rather than hallucination-prone, and is a strong talking point for a portfolio piece.

## 360 freeze-frame caveat (the one conditional)

Everything above runs on **events + lineups** files, which exist for *every* match. The **only** piece needing 360 data is the turnover-moment snapshot for non-shot turnovers.

- 360 (`three-sixty/`) exists only for selected competitions — e.g. Euro 2020 (raw release), Euro 2024, plus selected coverage noted in competition metadata (FA WSL, 2023 Women's World Cup, selected Champions League / La Liga).
- 360 frames show only players **visible in the camera frame** at the event — may be partial, not always all 22.
- Separately, **every shot** has a freeze frame attached (all visible players + goalkeeper), even in non-360 matches — and that's exactly the moment the goal-causation feature ends on.

**Implication for match choice:** pick one **360-covered match** (a Euro 2020/2024 knockout game is ideal — drama for the goal-causation demo + full freeze-frame coverage) so every feature lights up. Any other match still gives all 3 viz types, the full causation chain, and shot freeze-frames — only the non-shot turnover snapshot is lost.

## What other data would be needed

For the full scope as defined: **nothing beyond the open data.** You'd only look further for:
- **Continuous tracking** (every player every frame, for animated movement between events) — open-data 360 is event-snapshot, not continuous. Paid/restricted.
- **Live / current-season** matches — would need API-Football or similar (which lack this spatial granularity anyway). Open data is historical/selected.
- **Full league coverage / more matches** — paid.

None are needed for the MVP or the wow feature.

## Recommended MVP scope

**"Chat with a match."** One preloaded, recognizable, 360-covered match (events + lineups + 360 as static JSON in the repo).

- Layout: split view — chat panel + pitch panel.
- Flow: user question → AI tool call returns a validated structured object `{ vizType, filters }` → app filters preloaded events → pitch renders → chat shows a short text summary.
- Build the three filter-based viz types first (pass network, shot map, player action map), then add the goal-causation flow as the headline feature.
- Scope goal-resolution to **scoreline + ordinal + "click a goal on the shot map"** for the MVP. Defer free-form temporal parsing ("right after halftime", "last 10 minutes") — it greatly expands the moment-resolution surface. The shot map is the natural launcher.

## Suggested next steps for the continuing agent

The conversation ended with two offers the developer may take up:
1. Pull the actual list of **360-covered matches** from `competitions.json` so the developer can pick a specific game to build against. (Most immediate next action.)
2. Write concrete **pseudocode for the backward possession-chain reconstruction** against the StatsBomb event schema.
3. Define the full **marks output contract** unifying all three viz types plus the sequence trace.

## Reference links

- StatsBomb open data repo: https://github.com/statsbomb/open-data
- Event format / docs: the `doc/` directory in that repo
- 360 frames doc: `doc/Open Data 360 Frames v1.0.0` in the repo
- JS pitch/viz libraries (if useful): `d3-soccer` (`probberechts/d3-soccer` — pitch + heatmap + SPADL action plotter), `rabonajs` (lighter D3 wrapper). Rolling a custom SVG pitch is also very feasible and gives full styling control.
