import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

/** Four builds of the Felarx and three comparisons of them all, the last on screen. */
const crowd = async (page: Page) => {
  for (let added = 0; added < 3; added += 1) {
    await page.getByRole('button', { name: 'Actions for A · Felarx', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  }
  for (let added = 0; added < 3; added += 1) {
    await page.getByRole('button', { name: 'Compare', exact: true }).click();
    const picks = page.getByRole('dialog', { name: 'Add comparison' });
    await picks.getByRole('button', { name: 'Compare' }).click();
    await expect(picks).toHaveCount(0);
  }
};

/** The tabs on one row, inside the window, and how far down the bar they are. */
const rowOf = async (page: Page) => {
  const nav = page.getByRole('navigation', { name: 'Builds' });
  const tabs = nav.getByRole('listitem');
  const boxes = await Promise.all((await tabs.all()).map((tab) => tab.boundingBox()));
  const tops = new Set(boxes.map((box) => Math.round(box?.y ?? 0)));
  const end = Math.max(...boxes.map((box) => (box?.x ?? 0) + (box?.width ?? 0)));
  return { count: boxes.length, rows: tops.size, end, top: Math.min(...tops) };
};

test('keeps many tabs on one row, the rest behind a menu (ABA-616)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'On a phone the tabs wrap.');
  await page.setViewportSize({ width: 1792, height: 800 });
  await page.goto('/build');
  await expect(page.getByText('DoT DPS').first()).toBeVisible();
  await crowd(page);
  const last = page.getByRole('button', { name: /^C · Compare · Felarx vs/ });
  const version = page.getByText(/^Update \d+ · /).first();
  for (const width of [1792, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(last).toBeVisible();
    const more = page.getByRole('button', { name: / more$/ });
    await expect(more).toBeVisible();
    const { count, rows, end, top } = await rowOf(page);
    await expect(more).toHaveText(`${String(7 - count)} more`);
    expect(rows).toBe(1);
    expect(end).toBeLessThan(width);
    // Beside the bar's end where there is room, under it in a narrower window.
    const beside = await version.boundingBox();
    expect(top > (beside?.y ?? 0) + (beside?.height ?? 0)).toBe(width === 1280);
    expect(await violationsOn(page)).toEqual([]);
  }
  await last.hover();
  await expect(page.getByRole('tooltip')).toHaveText(/^C · Compare · Felarx vs .* Felarx$/);
  await page.getByRole('button', { name: / more$/ }).click();
  const hidden = page.getByRole('group', { name: 'Comparisons' }).getByRole('menuitem');
  await expect(hidden).toHaveCount(2);
  expect(await violationsOn(page)).toEqual([]);
  await hidden.first().click();
  await expect(page.getByRole('button', { name: /^A · Compare · Felarx vs/ })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect((await rowOf(page)).rows).toBe(1);
});
