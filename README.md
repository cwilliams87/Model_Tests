# Model Comparison Test: Zelda Clone

Compares how different Claude models handle the same open-ended build task.

## Folders

| Folder | Model | Model ID | Status |
|---|---|---|---|
| `Sonnet 5.5` | Sonnet 5.5 | `claude-sonnet-5-5` | Done |
| `Haiku 5.5` | Haiku 5.5 | `claude-haiku-5-5` | Done |
| `Opus 5.5` | Opus 5.5 | `claude-opus-5-5` | Done |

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

| Field | Sonnet 5.5 | Haiku 5.5 | Opus 5.5 |
|---|---|---|---|
| Date | | | |
| Effort level / fast mode | | | |
| Skills/plugins loaded | | | |
| Clarifying questions asked | | | |
| Turns / tool calls | | | |
| Tokens / cost | | | |
| Wall-clock time | | | |
| Output files | `zelda.html` | `index.html` | `thornvale/index.html` |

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
