# PYC gammble

[Play in the browser](https://pyc-gammble.vercel.app/) · [Open the standalone edition](https://pyc-gammble.vercel.app/PYC-gammble-offline.html)

An original first-person game with four competitive modes and a solo campaign. It runs in the browser with Three.js, a custom simulation and Web Audio. No login is required.

## Modes

Use **Modes** to set the arena, rules and bot difficulty. **Start Match** plays against bots. **Multiplayer** uses the same choices for a private match.

| Mode | Win condition |
| --- | --- |
| Classic TDM | First to 15, 30 or 50 eliminations or the leader after five minutes |
| Timed TDM | Highest score after 2, 5 or 10 minutes, with no score cap |
| Gun Rush | Every elimination changes your primary weapon. Reach the score limit or lead after three minutes |
| King of the Hill | Earn one point each second your team holds the ring alone. The ring moves every 35 seconds. Reach 60 or lead after five minutes |

Ties at the time limit are draws. Blue marks teammates, red marks opponents. Gold pickups give a primary and ammunition. Teal pickups swap equipment. Respawning is immediate. Gun Rush reserves weapon changes for eliminations.

## Play with friends

1. Choose a mode and map, then open **Multiplayer**. Give yourself a call sign and choose **Create room**.
2. Share the invitation link or eight-character code privately. Friends open **Multiplayer**, enter the code and choose **Join**.
3. Select **Start together** when everyone has joined. Two to eight people can play. The first guest is on the opposite team and further guests alternate sides. Bots fill empty seats.

The host simulates the round, so keep that tab in the foreground. Opening the menu does not pause an online match. A departing guest is replaced by a bot. The host leaving ends the session. Start a new room to play another round. There is no public matchmaking or persistent player account.

Room links grant access to anyone with the code. Use a nickname. The service relays temporary game messages through a same-origin WebSocket and attempts to reconnect after interruptions. Room membership lives in memory on one function instance. Different instances or browser throttling can cause connection failures. A direct WebRTC fallback uses public PeerJS signaling and can expose network addresses to peers. Same-browser tabs can use BroadcastChannel. Private rooms are intended for friends and a trusted host.

## Solo campaign

Open **Campaign** to play *Signal Lost*. Complete objectives in the Old Quarter, Pine Ridge, River Valley and Frostline. Follow gold markers and stay inside timed rings until the action completes. The radio choice in chapter three changes the route, the final chapter's starting benefit and the ending. Progress saves to this browser after each objective. A chapter restarts at its last completed objective with a fresh clock. Solo upgrades appear in **Loadout**. Online matches disable them.

**Field Notes** is a separate exploration mission without combat or a time limit. Search the 144 by 144 metre River Valley for three journals. Cabins, towers, roads and a shallow river share a single map. The four arenas load separately.

## Controls

| Action | Desktop |
| --- | --- |
| Move and look | WASD and mouse, or arrow keys to look |
| Fire and aim | Left click or F to fire, hold right click to zoom |
| Switch weapon and reload | 1, 2 or scroll wheel to switch, R to reload |
| Pick up and use equipment | E to pick up, Q to use |
| Sprint and jump | Shift and Space |
| Crouch, slide and go prone | Hold C, press C while sprinting, toggle Z |
| Vault and climb | Move toward a low edge and press Space, or face the ladder at a valley tower and press Space |
| Night vision | N |
| Map and inventory | M or the Map button |
| Scoreboard and pause | Hold Tab for scores, Esc or P for the menu |

On touch screens use landscape orientation. Move on the left stick and drag the right side to look. Drag the fire button to aim while shooting. Tap the crosshair to zoom.

**Settings** includes look, aim and touch sensitivity, field of view, graphics quality, contact or projected shadows, lighting, rain, camera motion, audio and FPS. Start on Medium. Dynamic shadows use WebGL. The software renderer uses simpler shading, weather and contact shadows. Optional radio speech requires a local English system voice. All objective text is visible without sound.

## Offline

Visit the game online and wait for **Offline ready** before disconnecting. Reopen the same address in the same browser. Reload after **Update ready** to load a newer release. Clearing site data removes cached resources and local progress.

For a portable copy choose **Settings → Save a standalone offline copy**. Open the saved HTML in a current desktop browser. The file contains the engine, game, fonts and images. A content security policy blocks network requests. Multiplayer is available only on the hosted edition. A local file has separate storage from the hosted game, and some browsers restrict file storage.

## Development

Use Node.js 22 or later. Run `npm ci`, then `npm run check` to build, run the test suite and check the offline cache and embedded modules. Run `python3 -m http.server 8080 --directory dist` for a solo server at http://localhost:8080. Vercel runs `node build.mjs`, serves `dist/` and hosts the WebSocket endpoint at `api/room.js`. Generated offline and service worker files stay out of source control.

The browser simulation runs in `dist/match.js`. Rule sets live in `modes.js` and campaign state in `story.js`. Rendering is split across `view.js`, arena builders, character and prop geometry, the HUD and a software rasterizer. The transport, room lifecycle and replicated state live in `relay.js`, `room.js` and `sync.js`. Checks use simulated inputs and mock canvas buffers for geometry tests. They do not certify frame rates or audio on every device.

## Credits

Original game logic, procedural models, animation and synthesized audio. Menu and landscape artwork generated for the project. Three.js r180, RoundedBoxGeometry and PeerJS are distributed with licenses in `dist/lib/`. Inter, Barlow Condensed, Oswald and DM Mono include their Open Font Licenses in `dist/assets/`. The relay uses the npm package ws.

