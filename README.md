# Tidebound — The Whale Isle

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/dafeiyu-game/tidebound-whale-isle/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/dafeiyu-game/tidebound-whale-isle/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An open-world browser game by **Dafeiyu**, entered in make.fun's
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000) bounty.

Tidebound — The Whale Isle is a 10–20 minute open-world adventure that runs instantly in your browser. The whole island rides on the back of a giant whale, and the whale is falling asleep. As the tides fade, you explore freely, help the islanders, grow stronger, and finally wake the whale's heart.

Roam five hand-built regions at your own pace: Harbor Village with its lighthouse, the bright Coral Shallows, the Pine Highlands, the Sunken Ruins, and the locked Whale's Heart. There are no linear levels — wander, gather, fight, or follow the golden quest markers whenever you are ready.

A five-chapter quest chain guides the journey: meet the elder, gather tide shells, clear out slimes, recover star fragments from the ruins, trade pearls for the Heart Key, defeat the guardian boss, and touch the heart crystal. Along the way you level up, restore health, and unlock real progression gear — Swift Boots for speed, a Lantern, the stronger Tide Blade, and the Heart Key that opens new areas. Collect 26 pearls, shells, and fragments, battle slimes and crabs with health bars and knockback, talk to villagers, and track everything with a HUD, quest tracker, and minimap. Death never erases progress: the tide simply washes you back to the village, fully healed. After the ending, the island stays open for free exploration.

Controls: WASD or arrow keys to move, Space/J to attack, E to talk and interact. On mobile, use the virtual joystick plus ATK and USE buttons.

Built as a single self-contained HTML file with no external dependencies. Just open and play.

By Dafeiyu


## Run locally

Serve the `game/` folder with any static HTTP server, or from the repo root:

```sh
node serve.ts   # then open http://localhost:8080
```

Hand in / build the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `game/index.html` — page shell and HUD
- `game/src/style.css` — HUD and overlay styling
- `game/src/game.js` — world generation, quests, combat, rendering, minimap
- `screenshots/` — real renders of the game (first by name is the cover)
- `vendor/makefun-game.ts` — make.fun kit library, unchanged

## License

MIT — see [LICENSE](LICENSE).
