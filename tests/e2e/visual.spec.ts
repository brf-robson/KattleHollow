import { expect, test } from '@playwright/test';
import { openTitle, prepare, press, startGame } from './helpers';

/**
 * Visual comparison of the menus against saved pictures in __screenshots__/.
 * The moving 3D scene is masked out, so only the interface is compared.
 * Fonts differ between systems, so the saved pictures are made on Linux (as in
 * CI) and the test is skipped elsewhere. After an intended change to the look,
 * refresh them with `npm run test:e2e:update`.
 */
test.skip(process.platform !== 'linux', 'reference pictures are made on Linux');

test('title screen looks the same', async ({ page }) => {
  await prepare(page, 'pt-BR');
  await openTitle(page);
  await page.waitForTimeout(1500); // entrance animation
  // The version number changes every release: mask it too.
  await expect(page).toHaveScreenshot('title.png', {
    mask: [page.getByTestId('game-canvas'), page.getByText(/^v\d+\.\d+\.\d+$/)],
  });
});

test('store looks the same', async ({ page }) => {
  await prepare(page, 'pt-BR');
  await openTitle(page);
  await startGame(page);
  await press(page, page.getByTestId('open-store-btn'));
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // Wait until every picture in the list has been drawn (slow without a GPU)...
  const thumbs = dialog.locator('[data-testid^="thumb-"]');
  await expect(thumbs.first()).toBeVisible();
  await expect
    .poll(() => thumbs.evaluateAll((els) => els.every((el) => el.querySelector('img')?.complete)))
    .toBe(true);
  // ...then mask them: 3D drawn on the CPU differs a little between machines.
  await expect(dialog).toHaveScreenshot('store.png', { mask: [thumbs] });
});
