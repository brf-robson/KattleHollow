import { expect, test, type Page } from '@playwright/test';
import { openTitle, prepare, press, startGame } from './helpers';

/**
 * Nothing spills off the screen and no button text is cut, for each screen
 * size in playwright.config.ts and both languages (Portuguese is longer).
 */
async function layoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (document.documentElement.scrollWidth > vw + 1) {
      problems.push(`page scrolls sideways (${document.documentElement.scrollWidth}px > ${vw}px)`);
    }
    const name = (el: Element) =>
      el.getAttribute('data-testid') ?? el.getAttribute('aria-label') ?? (el.textContent ?? '').trim().slice(0, 40);
    for (const el of Array.from(document.querySelectorAll('button, a[href], [role="tab"]'))) {
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (box.width === 0 || box.height === 0 || style.visibility === 'hidden') continue;
      // Ignore controls inside a scrolling list: they are reachable by scrolling.
      let scroller: Element | null = el.parentElement;
      let inScroller = false;
      while (scroller && scroller !== document.body) {
        const s = getComputedStyle(scroller);
        if (/(auto|scroll)/.test(s.overflowY + s.overflowX)) {
          inScroller = true;
          break;
        }
        scroller = scroller.parentElement;
      }
      if (!inScroller && (box.left < -1 || box.top < -1 || box.right > vw + 1 || box.bottom > vh + 1)) {
        problems.push(`off screen: "${name(el)}"`);
      }
      const html = el as HTMLElement;
      if (style.overflow !== 'visible' && html.scrollWidth > html.clientWidth + 2) {
        problems.push(`text cut: "${name(el)}"`);
      }
    }
    return problems;
  });
}

for (const lang of ['en', 'pt-BR'] as const) {
  test(`title, HUD and store fit the screen (${lang})`, async ({ page }) => {
    await prepare(page, lang);
    await openTitle(page);
    await page.waitForTimeout(1200); // title animations
    expect(await layoutProblems(page), 'title screen').toEqual([]);

    await startGame(page);
    expect(await layoutProblems(page), 'HUD').toEqual([]);

    await press(page, page.getByTestId('open-store-btn'));
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(400);
    expect(await layoutProblems(page), 'store').toEqual([]);
  });
}
