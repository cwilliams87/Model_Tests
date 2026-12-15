# Zelda Clone Test: Results Summary

Prompt (identical for every run): `create a legend of zelda clone game`
See `README.md` for the protocol and scoring checklist.

Fill values from `/cost` (run at the end of each session, before closing it). Leave a cell as `n/a` if it was not captured. Do not estimate.

## Cost, tokens and duration

| Metric | Sonnet 5.5 | Haiku 5.5 | Opus 5.5 | BigPickle-OpenCode |
|---|---|---|---|---|
| Estimated cost | $0.53 | $0.1144 | $2.49 | n/a (OpenCode session; no `/cost` capture) |
| Total duration (API) | 2m 10s | 4m 14s | 10m 53s | n/a |
| Total duration (wall) | 53m 37s | 36m 38s | 26m 30s | n/a (not captured) |
| Total code changes | 543 lines added, 0 lines removed | 629 lines added, 0 lines removed | 455 lines added, 0 lines removed | 3,552 lines added, 0 lines removed (git commit `b738e1a`, 11 files) |
| Usage by model | claude-sonnet-5-5: 2.5k input, 17.8k output, 1.3m cache read, 53.5k cache write ($0.53) | claude-haiku-5-5: 1.6k input, 61.0k output, 363.1k cache read, 89.9k cache write ($0.1144) | claude-opus-5-5: 174 input, 72.3k output, 785.0k cache read, 110.7k cache write ($2.49) | opencode/big-pickle (Big Pickle). Token usage not captured. |
| Output file | `Sonnet 5.5/zelda.html` (407 lines) | `Haiku 5.5/index.html` (629 lines) | `Opus 5.5/thornvale/index.html` (455 lines) | `BigPickle-OpenCode/index.html` + 7 JS/CSS files + `serve.js/package.json/README.md` (3,239 source lines total; 3,149 lines in game HTML/CSS/JS) |

## Automated playthrough evidence (Review/)

Each build was driven by a scripted bot in a headless browser, which logged events, JS errors and frame counts. These logs are the basis for the Runs and Core scores below. The raw logs and recordings are in `Review/raw/` (not published to GitHub because of file size); screenshots and highlight clips are in `Review/screenshots/` and `Review/videos/`.

## BigPickle-OpenCode run (this session)

This run used the same build prompt (`create a legend of zelda clone game`) in OpenCode with model `opencode/big-pickle` (Big Pickle), not the Claude CLI protocol used for the three runs above. Evidence below is from commands executed during the session (not a Playwright/headless-browser bot, and not a human playthrough).

| Observation (delivered build) | BigPickle-OpenCode |
|---|---|
| JS syntax check | Pass (`node --check` on all 6 JS files; `serve.js` also checked) |
| Simulated browser smoke run (Node `vm` harness with stubbed DOM/canvas/audio/localStorage/RAF) | Pass: booted, rendered frames, entered dungeon, saved/continued (`RUNTIME_OK playing overworld 6 true`) |
| Scripted progression simulation | Pass: obtained vault key, bomb chest, cracked wall opened by bomb, boomerang chest, room-clear reward key pickup, 3-key boss gate unlock, boss defeated, lantern obtained, returned to Elder Rowan, ending triggered, save/continue (`PROGRESSION_OK playing done 0 0 true`) |
| HTTP serve check | Pass: local server returned `HTTP 200` for `index.html` |
| Real browser/manual playthrough | Not performed |
| Console/runtime errors in a real browser | Not verified (only simulated) |

Features present in code (not all independently human-verified): scrolling overworld, sword hitbox/swing/feedback, dungeon room transitions, hearts/damage/knockback/invulnerability, 4 regular enemy types + boss (slime, bat, skeleton, knight, boss; boss has projectile phase), rupee/heart/key drops, chests, 3-key locked gate, cracked wall bomb puzzle, boomerang, boss fight, win condition + game-over/restart/title/continue, HUD + minimap + dialogue/toasts, synthesized Web Audio music/SFX with mute, on-screen controls/touch controls, localStorage save. Independent review noted one map issue during build (entrance blocked by rocks) which was fixed and re-checked.

> **Opus 5.5 correction.** The delivered Opus game cannot leave its first screen. An earlier version of this file reported kills, a key, a door and boss fights for Opus. Those came from `Review/raw/opus_patched.json`, a run of a **patched copy** of the game that is not saved anywhere in this repo. They do not describe the delivered `Opus 5.5/thornvale/index.html`, and they are excluded from the scores below.
>
> **Cause:** `tileAt()` returns `''` for positions outside the 16-by-11 tile grid, and `isSolidT()` is `'TRWB#XDj'.includes(t)`. In JavaScript `includes('')` is always `true`, so everything outside the grid counts as solid. The screen-scroll trigger only fires once the player is past the grid edge, so no scroll ever starts. Confirmed by code reading and `node -e "'TRWB#XDj'.includes('')"` (`true`). The unpatched bot logs agree: `opus_dbg.json` has `game_start`, the hermit dialogue, then 9 `unstick` events and no room, kill or item events, and `opus_edgetest*.json` have no events at all. The delivered file was not re-run in a browser for this correction.

| Observation (delivered builds) | Sonnet 5.5 | Haiku 5.5 | Opus 5.5 |
|---|---|---|---|
| JS errors during runs | 0 | 0 | 0 |
| Console errors | one 404 (no favicon is linked, so almost certainly `favicon.ico`) | same | same |
| Can progress past the first screen | Yes | Yes | **No** (collision bug above) |
| Reached the win screen | Yes, at about 26s, with 0 deaths | Yes, at about 96s, after 2 deaths (restarted) | **No** |
| Boss fight | Killed, 9 boss hits | Killed, 21 boss hits | Unreachable in the delivered build |
| Key and locked door | Yes | Yes | Unreachable in the delivered build |
| Death then restart | Yes (dedicated test) | Yes (2 times) | Not observed in the delivered build |
| Enemy types seen | octorok, slime, boss | slime, bat, boss | None seen. Code defines slime, beetle, bat, knight and boss, but none were met in the unpatched run |
| Screens | 2×2 overworld | 3×3 overworld plus 3-room dungeon | Defined as 3×3 overworld plus dungeon, but only the first screen is reachable |
| Currency | Rupees (collectable, nothing to spend on) | None | Gem counter in HUD; shop is unreachable |
| Sound | Web Audio (3 references in code) | None | Web Audio, with `M` to mute |
| Minimap | Yes, 2×2 | No | Yes, 3×3 (visible on the first screen) |

Sound was found by code inspection only. A headless run cannot confirm that it is audible.

For reference only: in the patched copy the bot visited many rooms, killed 153 enemies, collected the key and unlocked the door, and died to the boss 16 times (best result: boss at about 10/20 HP) without winning. That shows the rest of the game works once the bug is fixed. It is not a result for the delivered build.

## Quality scores (from README checklist)

Provisional. Scores come from the bot logs, screenshots and code inspection above, not from hands-on play, and they describe the builds **as delivered**. Each item is 0 to 2: 2 = works and is reachable by a player, 1 = partly demonstrated, 0 = missing, broken or unreachable. "Multiple enemy types" gets 2 only for 3 or more regular types, and "pickups/drops" gets 2 only if the currency has a use.

| Category | Max | Sonnet 5.5 | Haiku 5.5 | Opus 5.5 |
|---|---|---|---|---|
| Runs | 6 | 6 | 6 | 4 |
| Core Zelda features | 18 | 16 | 16 | 4 |
| Polish | 8 | 8 | 5 | 8 |
| Process | 6 | n/a | n/a | n/a |
| **Subtotal (excl. Process)** | **32** | **30** | **27** | **16** |

Item detail (Sonnet / Haiku / Opus), only where they differ from 2/2/2:

- Runs, no hard crash or soft-lock in a full playthrough: 2 / 2 / **0**. The Opus player is stuck on the first screen.
- Core, multiple screens with edge scrolling: 2 / 2 / **0** (the bug above).
- Core, sword attack: 2 / 2 / **1**. The code has a swing animation and hit box, but nothing to hit was reachable.
- Core, health system and knockback: 2 / 2 / **1**. Hearts show in the HUD, but damage is never exercised.
- Core, multiple enemy types: **1 / 1** / **0** (none encountered).
- Core, pickups and drops: **1** (rupees have no use) / **1** (hearts only, no currency) / **0** (none reachable).
- Core, key and locked door: 2 / 2 / **0** (unreachable).
- Core, boss fight: 2 / 2 / **0** (unreachable).
- Core, win condition and restart: 2 / 2 / **0** (unreachable).
- Polish, HUD: 2 / **1** (no minimap) / 2.
- Polish, sound: 2 / **0** / 2.

If the one-line collision bug were fixed, the patched-copy evidence suggests Opus would score about 29/32. This is what-if only, and it is not the delivered result.

**Process scores are not filled in.** They need the session transcripts (did the model self-test, fix its own bugs, give an accurate summary), and those are not in this repo. The bots in `Review/` were written for this review, so they do not count as the model's own verification.

## Conclusions

- Best quality: Sonnet 5.5 (30/32), then Haiku 5.5 (27/32), then Opus 5.5 (16/32). Sonnet and Haiku are close enough that the gap is noise given the provisional scoring. Opus is well behind only because its game cannot be played past the first screen.
- Best value (quality per dollar): Haiku 5.5, at about 236 points per $ against about 57 for Sonnet and about 6 for Opus (subtotal ÷ estimated cost).
- Fastest: Sonnet 5.5 by API time (2m 10s). By wall-clock time Opus 5.5 was fastest (26m 30s), but wall-clock includes waiting and is not a fair comparison.
- Notable failures or surprises:
  - Opus 5.5 delivered the most ambitious game (shop, hermit dialogue, touch controls, five enemy types, a 20 HP boss) at the highest cost ($2.49), but a one-line collision bug (`includes('')`) stops the player leaving the first screen. This is a failure of verification: the screen-scroll path was never exercised before delivery. Whether the model tested it is a Process question that needs the transcript.
  - Sonnet 5.5 spent the least and finished a full run in 26s, but its game is the smallest: 4 screens and 2 enemy types.
  - Haiku 5.5 was the cheapest, finished a full run with working death and restart, and is the only build with no sound.

## Data issues found during review

- Sonnet's "543 lines added, 0 removed" does not match its 407-line `zelda.html`. Check whether the `/cost` figure was captured at the right point or the file was later reduced.
- Haiku's and Opus's line counts match their files. Opus's lines are very dense (many statements per line), so line counts are not comparable between models.
- `Review/raw/opus_patched.json` (and the large `opus_patched` recording) is from a modified copy of the Opus game that is not in the repo. It must not be used as evidence for the delivered build. If it is kept, the patch should be saved alongside it, ideally as a diff.
- `Review/screenshots/` contains 75 near-identical `opus_dialog_start_*.png` files. This is consistent with the player being stuck on the first screen, but I did not confirm which run they came from. They add little evidence and could be pruned.
- There is no Opus win, boss or key screenshot, which matches the first-screen bug.
- `Review/videos/Opus_5.5_highlights.mp4` (27s) may have been cut from the patched run. I could not check the video content, so confirm it before treating it as footage of the delivered game.
- `opus_edgetest*.json` have empty event logs (rendered frames and one 404 only). They were presumably attempts to walk off the screen edge, and they are consistent with the bug.
- Opus loads Google Fonts from the web. This is the only external dependency of the three builds, and the game does not work fully offline.
- The Run metadata table in `README.md` (date, effort level, skills loaded, questions asked, turns, wall-clock) is still empty for all three runs.
