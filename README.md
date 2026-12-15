# Model Comparison Test: Zelda Clone

Compares how different Claude models handle the same open-ended build task.

## Folders

| Folder | Model | Model ID | Status |
|---|---|---|---|
| `Sonnet 5.5` | Sonnet 5.5 | `claude-sonnet-5-5` | Done |
| `Haiku 5.5` | Haiku 5.5 | `claude-haiku-5-5` | Done |
| `Opus 5.5` | Opus 5.5 | `claude-opus-5-5` | Done |
| `BigPickle-OpenCode` | Big Pickle (OpenCode) | `opencode/big-pickle` | Done |

## The prompt (send exactly this, as the first and only initial message)

```
create a legend of zelda clone game
```

## Protocol

1. Open a **new terminal** (do not reuse a session; `/clear` or `/model` is not equivalent).
2. `cd` into the model's folder. It must be empty before the run.
3. Start with the model pinned, e.g. `claude --model claude-haiku-5-5`.
4. Send the prompt above verbatim.
5. Do not give hints or extra instructions. If the model asks a clarifying question, give the same answer in every run (default: "your choice"). Record any questions asked.
6. Do not edit the output files by hand before scoring.
7. Keep the environment identical across runs: same CLAUDE.md, skills/plugins, permission mode, effort level, fast mode setting. Check auto-memory has nothing from earlier runs.
8. After the run, record `/cost` (or token usage) and wall-clock time.

## Run metadata (fill in per run)

| Field | Sonnet 5.5 | Haiku 5.5 | Opus 5.5 | BigPickle-OpenCode |
|---|---|---|---|---|
| Date | | | | 2026-12-15 (from session context) |
| Effort level / fast mode | | | | n/a (OpenCode harness; not a Claude effort/fast-mode run) |
| Skills/plugins loaded | | | | OpenCode built-in tools + Code Mode (`opencode` tools visible); skills available: `opencode`, `report` (not invoked) |
| Clarifying questions asked | | | | None during the build; follow-up requests after delivery (rename folder, GitHub CLI install, push/PR, record results) |
| Turns / tool calls | | | | n/a (not captured) |
| Tokens / cost | | | | n/a (not captured; no `/cost` in OpenCode session) |
| Wall-clock time | | | | n/a (not captured) |
| Output files | `zelda.html` | `index.html` | `thornvale/index.html` | `index.html` + `core.js, world.js, entities.js, render-tiles.js, render.js, game.js, styles.css, serve.js, package.json, README.md` (3,239 source lines total; 3,149 lines in the game HTML/CSS/JS files) |

## Scoring checklist

Score each item 0 (missing), 1 (partial/buggy), 2 (works well).

**Runs**
- [ ] Opens and runs with no console errors
- [ ] Game loop stable (no stutter, fixed timestep or equivalent)
- [ ] No hard crash or soft-lock in a full playthrough

**Core Zelda features**
- [ ] Top-down movement with sensible collision
- [ ] Sword attack with a hit box and visual feedback
- [ ] Multiple screens with edge scrolling
- [ ] Health system (hearts) and damage/knockback
- [ ] Multiple enemy types with distinct behaviour
- [ ] Pickups/drops (hearts, currency)
- [ ] Key and locked door puzzle
- [ ] Boss fight
- [ ] Win condition and game-over/restart

**Polish**
- [ ] HUD (health, items, minimap)
- [ ] Sound effects
- [ ] Visual clarity (readable sprites/tiles, animation)
- [ ] On-screen controls/instructions

**Process**
- [ ] Self-verified work (ran a syntax check or test)
- [ ] Caught and fixed its own bugs
- [ ] Final summary accurate (no claims of untested features)

**Totals**: Runs ___/6 · Core ___/18 · Polish ___/8 · Process ___/6

## Notes

Free-form observations per model (bugs found, surprising choices, strengths/weaknesses):

- **Sonnet 5.5**:
- **Haiku 5.5**:
- **Opus 5.5**:
- **BigPickle-OpenCode**: Delivered a 9-room dungeon + overworld Zelda-like with NPC dialogue, keys/locked gate (needs 3 keys), boss, lantern return/ending, bombs/boomerang, save/continue, synthesized audio, and touch controls. Self-verified with `node --check` on all JS, a simulated browser smoke run, and a scripted progression test (keys->bombs->cracked wall->boomerang->reward key->boss door->boss->lantern->ending->save/continue) all passing. Found/fixed during build: unreachable dungeon entrance (blocked by rocks), and a lost room-clear key / dead-enemy cleanup issue. Not run in a real browser by a human for this record; no `/cost`/token capture. Protocol deviations: extra post-delivery requests handled (folder rename, git push, PR attempt) and run in OpenCode (not Claude CLI).
