# KattleHollow

A short, cozy 3D game that runs in the browser. Gather wild herbs in a sunlit
clearing, brew teas at the porch kettle, trade at the market stall and
decorate your cabin. No timers, no losing: just one more cup.

Built with React 19, Three.js, Tailwind 4 and Vite. All models, textures and
sounds are generated in code, so there are no asset files to download.

## Play locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse drag | Look around |
| Space | Hop |
| E | Interact (gather, brew, place, trade, rest) |
| B | Store |
| J | Journal |
| M | Mute |
| Esc / P | Pause |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3000 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Game-rule tests (`node:test` via `tsx`) |
| `npm run lint` | Type check (`tsc --noEmit`) |

CI runs lint, tests and build on every push.

## Project layout

```
src/
  App.tsx              Game state, keyboard, which screen/modal is shown
  components/          Title screen, HUD, modals, 3D canvas, icons
  game/
    cozyLoop.ts        Rules: herbs, teas, coins, journal, save/load
    worldBuilder.ts    Scene assembly
    models.ts          Procedural 3D models
    textures.ts        Procedural textures
    audio.ts           Synthesized sounds and ambience
    worldMath.ts       Collision, camera, graphics presets
```

## Saves

Progress is saved in the browser's `localStorage` under the key
`kettlehollow-save-v1` (the original name, kept so old saves still load). The
stored object carries a `version`; `migrateSave` in `src/game/cozyLoop.ts`
upgrades any older format and fills in anything new. When you change
`CozyProgressState`, bump `SAVE_VERSION` and add a test for the old shape.

To start over, use **New Game** on the title screen or **Restart** in the
pause menu.
