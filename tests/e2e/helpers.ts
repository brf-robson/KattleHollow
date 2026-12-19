import { expect, type Page } from '@playwright/test';

export type Lang = 'en' | 'pt-BR';

/** Fresh browser storage with a chosen language, before the page loads. */
export async function prepare(page: Page, lang: Lang = 'en', extra: Record<string, string> = {}): Promise<void> {
  await page.addInitScript(
    ([language, entries]) => {
      // Only on the first load of the test, so a reload keeps the save.
      if (sessionStorage.getItem('e2e-ready')) return;
      sessionStorage.setItem('e2e-ready', '1');
      localStorage.clear();
      localStorage.setItem('kattlehollow-language', language);
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    },
    [lang, extra] as const,
  );
}

/** Collects page errors and console errors so a test can assert there were none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    // Headless WebGL warnings are about the test browser, not the game.
    if (/GPU stall|WebGL|GL_|swiftshader/i.test(text)) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

export async function openTitle(page: Page): Promise<void> {
  await page.goto('/?e2e=1');
  await expect(page.locator('[data-start="true"]')).toBeVisible();
}

/** From the title screen into the meadow, waiting for the first frames. */
export async function startGame(page: Page): Promise<void> {
  const start = page.locator('[data-start="true"]');
  // Tap on touch screens: a mouse click would make the game hide the touch controls.
  const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  // The software-rendered first frames can swallow an early press: retry until it starts.
  await expect(async () => {
    if (await start.isVisible()) await (touch ? start.tap() : start.click());
    await expect(start).toBeHidden({ timeout: 3000 });
  }).toPass({ timeout: 30_000 });
  await expect(page.getByTestId('game-canvas')).toBeVisible();
  await expect(page.getByTestId('hud-info')).toBeVisible();
  await page.waitForFunction(() => (window.__kattlehollowPerf?.drawCalls ?? 0) > 0);
  await page.waitForFunction(() => !!window.__kattlehollowE2E);
}

export async function playerState(page: Page) {
  return page.evaluate(() => window.__kattlehollowE2E!.snapshot());
}

export interface PixelStats {
  /** Share of sampled pixels that are almost black. */
  blackRatio: number;
  /** Number of distinct (coarse) colours among the samples. */
  distinctColors: number;
  /** Mean brightness, 0..255. */
  meanLuma: number;
}

/**
 * Measures what the 3D canvas really shows, from a screenshot (WebGL can't be
 * read back directly). Catches a black, blank or single-colour screen.
 */
export async function canvasPixels(page: Page): Promise<PixelStats> {
  const png = await page.getByTestId('game-canvas').screenshot();
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    const colors = new Set<number>();
    let black = 0;
    let luma = 0;
    let n = 0;
    const stride = 4 * 7; // every 7th pixel is plenty
    for (let i = 0; i < data.length; i += stride) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      luma += l;
      if (l < 8) black++;
      colors.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
      n++;
    }
    return { blackRatio: black / n, distinctColors: colors.size, meanLuma: luma / n };
  }, png.toString('base64'));
}

/** Tap on touch screens, click elsewhere (a click would switch a phone to mouse mode). */
export async function press(page: Page, target: ReturnType<Page['locator']>): Promise<void> {
  const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  await (touch ? target.tap() : target.click());
}
