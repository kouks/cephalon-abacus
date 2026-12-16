import { expect, type Page, test } from '@playwright/test';

/** 200 Monte Carlo runs take several seconds in the Worker on a slow CI runner. */
const RUNS_DONE = { timeout: 30_000 };

/** Run in the page as written: the e2e project has no DOM types. */
const scrollTo = (page: Page, y: number) => page.evaluate(`window.scrollTo(0, ${String(y)})`);
const scrollY = async (page: Page) => Number(await page.evaluate('window.scrollY'));

/** Where the section sticks: where its top meets its sticky offset, its target line just gone. */
const STICKS_AT = `(() => {
  const section = document.querySelector('section[aria-label="Target and run"]');
  const top = section.getBoundingClientRect().top + window.scrollY;
  return top - Number.parseFloat(getComputedStyle(section).top);
})()`;

test('the results fold their % kill and spread once stuck well past the top, and never flicker (ABA-476)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The results stick on a wide screen alone.');
  await page.goto('/build');
  const note = page.getByRole('region', { name: 'Target and run' }).getByText(/% kill/);
  await expect(note).toBeVisible(RUNS_DONE);
  const sticksAt = Number(await page.evaluate(STICKS_AT));
  const settled = async () => {
    await page.waitForTimeout(500);
    return scrollY(page);
  };
  // Just stuck, within the slack: nothing folds, so the page stays where it was put.
  await scrollTo(page, sticksAt + 10);
  expect(Math.abs((await settled()) - (sticksAt + 10))).toBeLessThan(1);
  await expect(note).toBeVisible();
  // Past the slack: folded, and the page, moved back by what folding took away, stays put.
  await scrollTo(page, sticksAt + 70);
  await expect(note).toBeHidden();
  const folded = await settled();
  expect(await settled()).toBe(folded);
  await expect(note).toBeHidden();
  await scrollTo(page, 0);
  await expect(note).toBeVisible();
});
