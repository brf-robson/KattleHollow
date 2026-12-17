<p align="center">
  <img src="public/icon-512.png" alt="KattleHollow icon: a copper kettle with a little sprout on its lid" width="160" />
</p>

<h1 align="center">KattleHollow</h1>

A short, cozy 3D game that runs in the browser. Gather wild herbs in a sunlit
clearing, brew teas at the porch kettle (and find secret blends by
experimenting), serve tea to animal visitors, trade at the market stall and
decorate your cabin inside and out. Finish the cabin to open the old grove
across the creek. No timers, no losing: just one more cup.

Built with React 19, Three.js, Tailwind 4 and Vite. All models, textures and
sounds are generated in code, so there are no asset files to download.

Available in **English** and **Português (Brasil)**. The game picks the
browser's language on first visit; change it any time under
Settings → Options → Language.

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
| J | Journal (tasks and album) |
| C | Photo mode (H hides its buttons) |
| M | Mute |
| Esc / P | Pause |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3000 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Game-rule and translation tests (`node:test` via `tsx`) |
| `npm run lint` | Type check (`tsc --noEmit`) |

CI runs lint, tests and build on every push.

## Project layout

```
src/
  App.tsx              Game state, keyboard, which screen/modal is shown
  components/          Title screen, HUD, modals, 3D canvas, icons
  i18n/
    en.ts              All player-facing text (reference language)
    pt-BR.ts           Portuguese translation, same keys as en.ts
    index.tsx          LanguageProvider and useI18n() hook
  data/                Content: herbs, teas, decor, spots, visitors, tasks,
                       milestones and world layout (tests check they fit)
  game/
    cozyLoop.ts        Rules: herbs, teas, visitors, milestones, coins, journal, garden, album, save/load
    worldTime.ts       Game clock, seasons, weather, night herbs (data in src/data/seasons.ts)
    skyCycle.ts        Lighting keyframes for the day, weather and season colours
    precipitation.ts   Rain, snow, leaves and petals (GPU-animated)
    worldBuilder.ts    Scene assembly (meadow, grove, decor spots)
    interior.ts        The room inside the cabin
    models.ts          Procedural 3D models (cabin, herbs, stall, player)
    artifactModels.ts  Decor pieces, painted in the chosen colour
    visitorModels.ts   Animal visitors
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

## Adding or changing text

Never write player-facing text directly in a component. Add the key to
`src/i18n/en.ts`, add the same key to `src/i18n/pt-BR.ts`, and read it with
`const { t } = useI18n()`. Text that needs numbers or names is a function, for
example `t.store.sellOne(price)`. TypeScript and `npm test` fail if a key is
missing in either language.

To add another language, create `src/i18n/<code>.ts` typed as `Dictionary`
and register it in `DICTIONARIES` in `src/i18n/index.tsx`.

## Website

`site/index.html` is the presentation page (English and Portuguese, no build
step). `npm run build:site` builds the game with relative paths into
`site-dist/play/` and copies the page next to it, so the page's "Play"
button opens `play/`.

`.github/workflows/pages.yml` publishes `site-dist/` to GitHub Pages on every
push to `main`. To turn it on: **Settings → Pages → Source: GitHub Actions**.
Pages on a private repository needs a paid GitHub plan; otherwise make the
repository public or upload `site-dist/` somewhere else (itch.io accepts it as
an HTML game).
