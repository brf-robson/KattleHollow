import { expect, test } from '@playwright/test';
import { canvasPixels, openTitle, prepare, startGame, watchErrors } from './helpers';

// The game opens, shows the meadow and reports sane render numbers,
// in both languages and on every screen size in playwright.config.ts.
for (const lang of ['en', 'pt-BR'] as const) {
  test(`opens and draws the meadow (${lang})`, async ({ page }) => {
    const errors = watchErrors(page);
    await prepare(page, lang);
    await openTitle(page);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('[data-start="true"]')).toHaveText(lang === 'en' ? /Enter/i : /Entrar/i);

    await startGame(page);
    // Let a few frames settle (fog, sky, first shadow pass).
    await page.waitForTimeout(1500);

    const pixels = await canvasPixels(page);
    expect(pixels.blackRatio, 'canvas is mostly black').toBeLessThan(0.5);
    expect(pixels.distinctColors, 'canvas looks blank or flat').toBeGreaterThan(40);
    expect(pixels.meanLuma).toBeGreaterThan(20);

    const perf = await page.evaluate(() => window.__kattlehollowPerf!);
    expect(perf.firstFrameMs).toBeGreaterThan(0);
    expect(perf.drawCalls).toBeGreaterThan(0);
    expect(perf.triangles).toBeGreaterThan(0);

    expect(errors).toEqual([]);
  });
}

test('touch screens get the on-screen controls', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await prepare(page);
  await openTitle(page);
  await startGame(page);
  await expect(page.getByTestId('touch-controls')).toBeVisible();
  await expect(page.getByTestId('touch-hop')).toBeVisible();
});
