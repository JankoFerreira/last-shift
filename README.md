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
| Move / sprint / jump | WASD / Shift / Space |
| Crouch | Hold C or left Ctrl |
| Aim down sights | Hold right mouse |
| Fire / reload | Left mouse / R |
| Pistol / arc repeater / scattergun | 1 / 2 / 3 |
| Throw a pulse grenade | G |
| Toggle the synth rhythm track | M |
| Pause | Esc |

## Rhythm assault

Clear three distinct yards in one five-wave run. Wave 1 opens the Freight Depot transfer gate. Waves 2 and 3 secure the Iron Foundry. Waves 4 and 5 end at the Relay Station. Follow the HUD bearing and distance and walk through the raised green gate to enter the next arena. Health, weapons, ammunition, grenades and score carry forward. Shots within 95 ms of the 120 BPM pulse build a bonus chain. The pistol fires one round per click, the repeater fires continuously while held, and the scattergun fires seven pellets per shell. Each weapon retains its own magazine. Switch during a reload to cancel it.

Red drones rush the player. Amber drones lock their charge direction after flashing. Pink ground sentinels walk around cover and telegraph a slow plasma bolt. Dodge sideways or crouch behind a lane divider. The rail platform opens a second loop behind the starting position. The green medical case on the northwest route restores up to 45 health.

Start with two bouncing pulse grenades. Each new wave replenishes one, up to three. Close blasts deal more damage. Accuracy counts shots with at least one pellet hitting an enemy. Grenade kills count towards score.

## Source

React renders the HUD and menu. Three.js handles the arena, weapons, animated enemies, wet-ground reflections and player camera. All graphics and sounds are generated locally. The MIT notices are in THIRD-PARTY-LICENSES.txt.
