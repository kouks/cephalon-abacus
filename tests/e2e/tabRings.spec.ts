import { expect, type Page, test } from '@playwright/test';

/** The edges of an element's outline that a box round it cuts off, as text: specs have no DOM types. */
const cutOff = (page: Page, selector: string) =>
  page.evaluate(`(() => {
  const element = document.querySelector('${selector}');
  const { outlineOffset, outlineWidth } = getComputedStyle(element);
  const out = parseFloat(outlineOffset) + parseFloat(outlineWidth);
  const { top, right, bottom, left } = element.getBoundingClientRect();
  const cut = new Set();
  for (let box = element.parentElement; box !== null; box = box.parentElement) {
    if (getComputedStyle(box).overflow === 'visible') continue;
    const edges = box.getBoundingClientRect();
    if (top - out < edges.top) cut.add('top');
    if (right + out > edges.right) cut.add('right');
    if (bottom + out > edges.bottom) cut.add('bottom');
    if (left - out < edges.left) cut.add('left');
  }
  return [...cut];
})()`);

const RINGED = '[role="tab"][data-tutorial-ring]';
const FOCUSED = '[role="tab"][data-focus-visible]';

test('a ring on a dialog’s tab is whole, the tutorial’s and the keyboard’s (ABA-634)', async ({
  page,
}) => {
  await page.goto('/build');
  const bar = page.getByRole('region', { name: 'Tutorial' });
  await page.getByRole('button', { name: 'Tutorial' }).click();
  for (let step = 1; step < 6; step += 1)
    await bar.getByRole('button', { name: /^(Skip step|Next)$/ }).click();
  await expect(bar.getByRole('heading', { name: 'Set a conditional' })).toBeVisible();
  await page.getByRole('button', { name: /^Conditionals/ }).click();
  const dialog = page.getByRole('dialog');
  const ringed = dialog.locator(RINGED);
  await expect(ringed).toContainText('Conditionals');
  expect(await cutOff(page, RINGED)).toEqual([]);
  await ringed.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.locator(FOCUSED)).toContainText('Combat and effort');
  expect(await cutOff(page, FOCUSED)).toEqual([]);
});
