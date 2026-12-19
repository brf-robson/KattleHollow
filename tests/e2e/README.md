# Browser tests

These tests open the real production build in Chromium and play it like a
person would. They complement `npm test`, which checks the game rules.

| File | What it checks |
|---|---|
| `boot.spec.ts` | The game opens in English and Portuguese, the 3D canvas really shows the meadow (not black or blank, measured from its pixels), draw calls and first-frame time are reported, no errors in the console. Phones get the touch controls. |
| `play.spec.ts` | A small robot player: walks with W, hops with Space, opens and closes the store, journal and pause menu, and finds "Continue" after reloading the page. |
| `layout.spec.ts` | Title screen, HUD and store fit the screen in both languages: nothing scrolls sideways, no button is off screen or has its text cut. |
| `visual.spec.ts` | The title screen and store look the same as the saved pictures in `__screenshots__/` (the moving 3D scene is masked out). |

Each test runs on three screens: desktop (1366×768), phone (Pixel 7) and
phone on its side.

## Running

```bash
npx playwright install chromium   # once
npm run test:e2e                  # builds the game, serves it and runs everything
npx playwright test --project=phone layout   # one screen, one file
npm run test:e2e:docker           # refresh the saved pictures (Docker)
```

The visual comparison only runs on Linux; on Windows and Mac it is skipped.
The saved pictures are made inside the official Playwright Docker image
(`mcr.microsoft.com/playwright:v1.63.0-noble`), the same one CI runs in, because
text wraps a little differently with other system fonts. After an intended
change to the look, refresh them with `npm run test:e2e:docker` (needs Docker,
on Linux or WSL), or ask Claude to. When you upgrade `@playwright/test`, change
the image tag in that script and in `.github/workflows/ci.yml` too.

The tests open the game with `?e2e=1`, which adds a read-only
`window.__kattlehollowE2E.snapshot()` (player position, inside the cabin or
not). It can't change anything, and without the flag it isn't there.

The headless browser has no GPU, so the game runs in its safe graphics mode
(no shadows or post effects). That is on purpose: it also checks the path
that slow phones take.
