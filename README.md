# Pasar Apung Bulan Purnama

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/banakaba619-pecut/pasar-apung-bulan-purnama/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/banakaba619-pecut/pasar-apung-bulan-purnama/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**805 differences · 60 tide scenes · 12 nights × 5 tide pages · full-moon floating market · twin loupe ·
blink-compare · sambal streak ×5 · boss night.**

Under the full moon, Mimi the orange tabby rows her boat through the
floating market — but Raja Tikus the rat king slips between the lantern-lit
boats first and swaps **13 cargoes** in the right-hand panel. Spot all 13
differences in each of **12 nights** (mango boats, chili rafts, flower
canoes, festival of lamps, fish dock, spice barges …) before the market
bell rings — and on the final **Raja Tikus boss night he swaps 18
things**, the bell rings in 60 seconds, only 2 hints are allowed, and
every find pays double. Press **A** to turn the tide-almanac page: the tide
repaints every night with a fresh seeded swap set — 12 nights × 5 tide
pages = **60 scenes**, (11 × 13 + 18) × 5 = **805 differences**.

## How to play

- **Click** a difference in either panel. Found differences get a glowing
  green ring and check on **both** panels; the giant red counter shows how
  many are **LEFT**.
- **Sambal streak** — consecutive finds raise the multiplier ×1 → ×5,
  shown as lit chilies and a flickering flame behind the ×N. A wrong click
  costs **−5 seconds** (−8 in rain/storm) and puts the streak out.
- **Exact forecast** — the bottom strip always shows the maths:
  `NEXT FIND 160 = 40 BASE x4 STREAK · FIND 3 MORE · HINT -30`
  (boss base 80), plus the story banner and 12 chapter cards.
- **M** — **twin loupe**: the same magnifier mirrored in both panels at
  the cursor's spot, so a difference can be compared inside the lenses.
- **B** — **blink-compare**: the right panel flashes between original and
  changed, so differences jump out.
- **H** — quadrant hint (3 per night, −30 pts; −15 in mist): a dashed
  quadrant lights up on both panels.
- **Arrow keys + Enter** — move the reticle and mark by keyboard.
  **1 / 2 / 3** — easy / normal / hard timers. **R** restart, **0** mute.
- Six mutation kinds: vanish, recolor, resize, shift, relabel (watch the
  sign price!), and extra. Both panels render from one scene-graph, so
  every difference is registered and fair.
- **Night weather** — every night has weather painted identically over
  both panels (moonbright, breeze leaves, mist bands, rain, boss storm)
  and one honest rule on the chip: moonbright clear bonus +3/sec, breeze
  loupe ×2.2, mist hints −15, rain/storm wrong clicks −8s.
- **Festival nights** (4 and 8) pay extra coins per find; one
  **golden-chili difference** each night is worth +100 flat; Raja Tikus
  **steals 5 seconds** once a night if you dawdle.
- **Coin shop** between nights: +1 hint, stronger loupe, +10 seconds —
  plus a daily quest, achievement badges, star ratings per night, and a
  full-moon ledger with confetti at the end.
- Deterministic seeded nights, WebAudio water plips and lantern chimes,
  no libraries, no network: open `game/index.html` or run `node serve.ts`.

## Entry

`node main.ts` copies `game/` and `screenshots/` to `/output` and writes
the judge dossier. Outside the grader, set `MAKEFUN_OUTPUT_DIR`.
