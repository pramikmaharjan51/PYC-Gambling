# PYC gammble

A first-person 4v4 team deathmatch game that runs in the browser. You play on Avalanche with three bots against four Crimson bots. Each match runs locally. The game has no multiplayer server, login, installer or payment system.

## Play

Choose **Loadout** for a primary and one piece of equipment. Select the location or the settings below **Start Match** to choose an arena, daylight or night vision, bot difficulty and a score limit. The first team to 15, 30 or 50 eliminations wins. When five minutes expire, the higher score wins.

- **Frostline** is a snowy Himalayan relay station.
- **Pine Ridge** has timber stacks, trees and short sightlines through the center.
- **Old Quarter** has shuttered shops and a more open central street.

All three are fictional arenas inspired by Nepal. Blue markers indicate teammates. Red markers indicate opponents. Gold pickups change your primary and refill ammunition. Teal pickups replace your equipment. Each respawn restores your loadout immediately.

| Action | Desktop controls |
| --- | --- |
| Move and look | WASD and mouse, or arrow keys to look |
| Fire and aim | Left click or F to fire, hold right click to zoom |
| Switch weapon or reload | 1, 2, scroll wheel or R to reload |
| Pick up and use equipment | E to pick up, Q to use |
| Sprint, jump and crouch | Shift, Space and C |
| Night vision | N |
| Scoreboard and pause | Hold Tab for scores, Esc or P to pause |

For touch screens, play in landscape. Move with the left stick, drag on the right to look and drag on the fire button to aim while firing. Tap the crosshair for zoom.

## Play offline

Open https://pyc-gammble.vercel.app/ once with an internet connection. Wait for **Offline ready**, then use the same URL in that browser. Browser data must be retained. Private browsing or clearing site data can remove the saved game.

The Settings panel also provides a standalone HTML edition for desktop browsers. Save the file and open it in a current version of Chrome, Edge, Safari or Firefox. The standalone edition embeds the models, engine, all arenas, fonts and artwork and blocks external network connections.

## Running locally

Run `npm run build` from the repository root to generate the offline HTML file and service worker. The static website is in `dist/`. Serve that folder over HTTP. From the repository root, run `python3 -m http.server 8080 --directory dist` and open http://localhost:8080. No bundler or dependency installation is required. Run `npm test` with Node.js 22 or later for the simulation tests. Vercel serves the same directory via `vercel.json`.

The 3D renderer uses WebGL 2 and adapts its resolution. A simpler software renderer can display the same game when graphics acceleration is unavailable. Performance depends on the device and browser. Audio starts after interaction. Graphics, controls and loadout preferences are stored locally.

## Credits

Original arena layouts, procedural models, HUD, game logic and synthesized audio. Menu and landscape artwork generated for this project. Three.js r180 including RoundedBoxGeometry is distributed under its MIT license in `dist/lib/`. Local font subsets include Inter, Barlow Condensed, Oswald and DM Mono. Their Open Font Licenses are in `dist/assets/`.
