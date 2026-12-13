# golden-hour-harbor-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/azkamahvin88/golden-hour-harbor-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/azkamahvin88/golden-hour-harbor-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Golden Hour Harbor** — a dawn-to-dusk mangrove fishing game drawn entirely
with canvas code. Cast from a lantern-lit pier into teal water under a warm
sky, hook what bites, and win the reel-tension fight without snapping the
line. Sell the basket, upgrade your rod, and fill the logbook before the
light dies.

- **48 species in 6 zones** — Mangrove Shallows, River Mouth, Reef Edge,
  Deep Channel, Dusk Lagoon and the Golden Shoal, each with its own fish,
  from Mudskipper to the Mythic Golden Marlin.
- **A living day clock** — dawn, noon, dusk and night melt into each other,
  changing the palette, the spawns (fish feed at their favourite hour) and
  the mood; weather (clear, breeze, rain, mist) changes bite rates too.
- **Real fishing mechanics** — aim and charge the cast (mouse or keyboard),
  watch the bobber, strike inside the bite window (a perfect hook earns a
  head start), then hold/release through surges to keep the tension needle
  in the green while the fish leaps on the line.
- **An economy that counts the day** — catch counter, basket, coins and a
  running "day worth" in the day log and the shop; 12 baits, 8 rods/reels,
  20 quests and 12 achievements.
- **All art and sound are code** — parallax mangrove ridges, a detailed
  procedural fish renderer, splash particles, fireflies, and WebAudio-synth
  surf, birds, reel clicks and catch chimes. No assets, no network.

## Run it

```sh
# play: open game/index.html in desktop Chrome (static, offline), or serve it:
python3 -m http.server 8080 --directory game
# then visit http://localhost:8080

# hand-in build (Node 22): copies game/ + screenshots/ and writes the dossier
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: hold **mouse / SPACE** to charge and release to cast, click/SPACE
to strike, hold to reel; **A/D** aim, **1–6** travel between zones, **B**
bait, **R** rod, **L** day log, **S** shop, **Q** quests, **M** mute.
Progress saves in `localStorage`. Showcase states for screenshots:
`game/index.html?demo=hero|log|shop|dusk`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=d7ry1fct&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
