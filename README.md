# Fogharbor Courier · 雾港送信人

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/kongshan2026/fogharbor-courier/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/kongshan2026/fogharbor-courier/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

A top-down open-world delivery game on one small foggy island. Five landmarks —
Fish Market, Clock Tower, Hill Shrine, Ferry Dock and the Fog Lighthouse on
its own islet — six deliveries that walk you across the whole map, and three
ways to travel: on foot (anywhere, even up the shrine steps), by bicycle
(fast on roads, too steep for the hill) and by rowing boat (across the
channel to the lighthouse).

Built for make.fun's "Make the best open world game" bounty. Original idea,
art, sounds and names; every picture is drawn and every sound synthesized in
code, so the game has no asset files and makes no network requests.

## Play

Needs Node.js 22.18+ and a desktop browser.

```sh
node serve.ts
# open http://localhost:8080
```

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Shift | Sprint (stamina) |
| E | Talk, pick up, deliver |
| F | Ride / park the bicycle, board / leave the boat |
| M | Big map (minimap is always on) |
| Mouse click | Set a waypoint and walk there |
| Mouse wheel | Camera zoom |
| N | Mute · Shift+R clears the save |

Follow the golden dotted route to the current delivery. Deliver inside the
bonus window for extra coins, earn kindness hearts, and find the 12 lost
shells on the beaches. Day turns to dusk and night, fog rolls in at dawn and
evening, and the lighthouse beam sweeps the channel. Progress saves in
localStorage.

## Layout

- `game/index.html` — the page; everything it loads is under `game/`
- `game/src/world.js` — island terrain, landmarks, roads, people, quests
- `game/src/render.js` — canvas painter: sea, island, landmarks, vehicles, fog
- `game/src/hud.js` — quest tracker, minimap, big map, dialogue, panels
- `game/src/audio.js` — WebAudio sound effects, synthesized
- `game/src/main.js` — state, input, movement, vehicles, quest chain, save
- `screenshots/` — four real renders (`#shot1` … `#shot4` in the URL pose them)
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged
- `serve.ts` — local static server for play-testing

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.
