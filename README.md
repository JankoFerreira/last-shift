# Last Shift

A five-wave first-person arcade survival game set in a rain-slick freight depot. Built with React, TypeScript, Three.js and Vite.

## Play immediately

Double-click **Last-Shift.html** in the downloaded project, or open the separately supplied file in desktop Chrome or Edge. Click **Play** to capture the mouse. This standalone build contains the renderer, models, textures, effects and audio synthesis. It works offline.

## Run the source

Install Node.js 22 LTS or later and open a terminal in the extracted project folder.

```sh
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open http://127.0.0.1:5173. The first npm install needs access to the npm registry.

## Build and preview

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Open http://127.0.0.1:4173. The build writes a conventional static site plus the portable, self-contained **dist/Last-Shift.html**.

## Controls

| Action | Input |
| --- | --- |
| Move | W, A, S, D |
| Look | Mouse |
| Jump | Space |
| Sprint | Either Shift key |
| Fire one round | Left click |
| Reload | R |
| Pause and release mouse | Esc |

## Surviving the shift

Red lights mark rush drones. The wider, amber drones lock their charge direction when their lights begin to flash. Sidestep and fire while their lights turn cyan in recovery. Each gate flashes before a drone enters. A wave begins with four drones and each subsequent wave adds two.

Jump onto the low lane dividers or take the shortcut from the loading dock onto the green container marked D–14. The green medical case behind the NORTHLINE container restores up to 45 health and returns after 17 seconds or between waves. Spare magazines are unlimited. A reload takes 1.05 seconds and pauses with the game.

Rush drones award 100 points and heavy drones award 260. Accuracy counts hits divided by rounds fired. The best completed-run score is saved in this browser when local storage is available.

## Source layout

- `src/GameUI.tsx` renders the React menus, HUD and score screen.
- `src/main.ts` handles controls, collision, encounters, HUD and game states.
- `src/yard.ts` builds depot architecture, collision bounds and signage.
- `src/atmosphere.ts` draws the yard crane, rain, lamp halos and wet-ground effects.
- `src/actors.ts` builds the procedural drone and pistol models and synthesizes audio.
- `standalone.mjs` inlines the production bundle into a portable HTML file.

Three.js is distributed under the MIT license included in THIRD-PARTY-LICENSES.txt.
