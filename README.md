# turkey-escape-game-bot

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/im-flow/turkey-escape-game-bot/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/im-flow/turkey-escape-game-bot/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Tom's Pardon Run — A Turkey's Great Escape

A complete, original turkey escape game that plays offline in a desktop browser from its own files. Tom the turkey has 4 minutes before Thanksgiving dinner is served. He must sneak, dash and decoy his way through five zones — Coop Yard, Barnyard, Barn Loft, Farmhouse Kitchen and Moonlit Woods — to reach the Pardon Gate.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. No network requests, no libraries, no build step — plain HTML + canvas JavaScript, with synthesised WebAudio sound.

## Play

- **WASD / arrows** — move
- **Shift** — sneak (slower, quieter, harder to spot)
- **Space** — dash (uses stamina)
- **Q** — toss a corn decoy to lure the farmer away
- **E** — gobble (loud — pulls the farmer toward you)
- **P** — pause, **R** — restart, **M** — mute, **Enter** — start / continue

## Systems

- **Stealth AI** — farmers patrol waypoints with vision cones and hearing; states patrol → suspicious → chase → search. Hide in haystacks to break line of sight.
- **Farm dog** — faster, shorter vision, barks to pull farmers toward you when it spots you.
- **Hazards** — roaring ovens with a heat aura, falling carving knives, spinning carving knives, and a 4-minute dinner countdown.
- **Tools & economy** — corn decoys (limited), stamina dash, golden feathers (+50, refill stamina), wishbones (+1 life), a brass key that unlocks the Barnyard gate.
- **Progression** — five zones with different enemy mixes, objectives and layouts, all deterministic from fixed seeds; score, distance, lives, alert meter, minimap and per-zone objectives on a dense HUD.
- **Win / lose** — reach the Pardon Gate in zone 5 to be pardoned; get caught by the farmer or dog, hit by too many knives, roasted by an oven, or run out the dinner timer, and it is game over — with a restart and a best score kept locally.

## How it is built

Plain HTML, canvas 2D and vanilla JavaScript — no libraries, no network. `game/src/config.js` holds every tuning number and the five level definitions; `world.js` is the simulation (AI, hazards, pickups); `render.js` draws everything; `audio.js` synthesises all sound.

---

<sub>Entered on [make.fun](https://make.fun/?ref=d6c5jsze&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
