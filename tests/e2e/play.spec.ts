import { expect, test } from '@playwright/test';
import { openTitle, playerState, prepare, startGame, watchErrors } from './helpers';

// A small "robot player": walks, hops, opens the menus and checks the save.
// Keyboard and mouse only, so it runs on the desktop project.
test.beforeEach(async ({ isMobile }) => {
  test.skip(isMobile, 'keyboard play runs on desktop');
});

test('walks and hops around the meadow', async ({ page }) => {
  const errors = watchErrors(page);
  await prepare(page);
  await openTitle(page);
  await startGame(page);

  const start = await playerState(page);
  // Hold W until the player has walked a metre. On a slow machine the game
  // runs in slow motion (each frame's step is capped), so wait on distance, not time.
  await page.keyboard.down('KeyW');
  await expect
    .poll(
      async () => {
        const now = await playerState(page);
        return Math.hypot(now.x - start.x, now.z - start.z);
      },
      { message: 'player did not move with W', timeout: 20_000 },
    )
    .toBeGreaterThan(1);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(300); // come to a stop before the hop
  const walked = await playerState(page);

  await page.keyboard.down('Space');
  let highest = walked.y;
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(40);
    highest = Math.max(highest, (await playerState(page)).y);
  }
  await page.keyboard.up('Space');
  expect(highest - walked.y, 'player did not hop').toBeGreaterThan(0.05);

  expect(errors).toEqual([]);
});

test('opens and closes the store, journal and pause menu', async ({ page }) => {
  const errors = watchErrors(page);
  await prepare(page);
  await openTitle(page);
  await startGame(page);
  const dialog = page.getByRole('dialog');

  await page.getByTestId('open-store-btn').click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByTestId('open-journal-btn').click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('hud-info')).toBeVisible();

  expect(errors).toEqual([]);
});

test('keeps progress after closing the page', async ({ page }) => {
  await prepare(page);
  await openTitle(page);
  await expect(page.getByTestId('new-game-btn')).toHaveCount(0);
  await startGame(page);
  // The save is written every few seconds while playing.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('kettlehollow-save-v1')), { timeout: 15_000 })
    .not.toBeNull();

  await page.reload();
  await expect(page.locator('[data-start="true"]')).toContainText(/Continue/i);
  await expect(page.getByTestId('new-game-btn')).toBeVisible();
});
