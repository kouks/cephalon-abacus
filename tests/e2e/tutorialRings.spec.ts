import { expect, type Locator, type Page, test } from '@playwright/test';

/** Each step, in order, and the control its ring is on before anything is opened. */
const RINGS = [
  ['The numbers', '[data-tutorial="results"]'],
  ['Add a mod', '[data-tutorial="mods"]'],
  ['Four more', '[data-tutorial="mods"]'],
  ['Add an arcane', '[data-tutorial="arcane"]'],
  ['Set a conditional', '[data-tutorial="conditionals"]'],
  ['Add a buff', '[data-tutorial="buffs"]'],
  ['Read the result', '[data-tutorial="results"]'],
] as const;

const ringOn = (page: Page, selector: string) => page.locator(`${selector}[data-tutorial-ring]`);

/**
 * Where the ringed control is: in the room between the band, where it sticks, and the bar, 24px
 * clear of both, or its top at the room's where it is taller. In the page's own words, as specs have
 * no DOM types.
 */
const placeOn = (page: Page) =>
  page.evaluate(`(() => {
  const control = document.querySelector('[data-tutorial-ring]');
  const band = document.querySelector('[data-tutorial="band"]');
  const { position, top: sticksAt } = getComputedStyle(band);
  const isStuck = position === 'sticky';
  const { top, bottom } = control.getBoundingClientRect();
  const foot = document.querySelector('section[aria-label="Tutorial"]').getBoundingClientRect().top;
  const from = isStuck ? (band.contains(control) ? 0 : band.offsetHeight + parseFloat(sticksAt) + 24) : 24;
  const to = foot - 24;
  const isIn = bottom - top > to - from ? Math.abs(top - from) < 1 : top > from - 1 && bottom < to + 1;
  return isIn ? 'in view' : [top, bottom, 'not in', from, to].join(' ');
})()`);

const expectInView = (page: Page) => expect.poll(() => placeOn(page)).toBe('in view');

/** From where a step's control may be out of view: the page's foot, or its top. */
const scrollAway = (page: Page, isDown: boolean) =>
  page.evaluate(`window.scrollTo(0, ${isDown ? '1e6' : '0'})`);

/** Past the steps to read and those to do alike, each ring checked and shown on the way. */
const passRings = async (page: Page, bar: Locator) => {
  for (const [index, [title, selector]] of RINGS.entries()) {
    await expect(bar.getByRole('heading', { name: title })).toBeVisible();
    await expect(ringOn(page, selector)).toHaveCount(1);
    await expectInView(page);
    await scrollAway(page, index % 2 === 0);
    await bar.getByRole('button', { name: 'Show me' }).click();
    await expectInView(page);
    await scrollAway(page, index % 2 === 1);
    await bar.getByRole('button', { name: /^(Skip step|Next)$/ }).click();
  }
};

test('each step rings its control in view, and the last ones are done by looking (ABA-624, ABA-648)', async ({
  page,
}) => {
  await page.goto('/build');
  // With the first fight's runs in, the step that asks for them is done when it is reached.
  await expect(page.getByRole('heading', { name: '200 runs' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Tutorial' }).click();
  const bar = page.getByRole('region', { name: 'Tutorial' });
  await bar.getByRole('button', { name: 'Show me' }).click();
  await expect(ringOn(page, '[data-tutorial="target"]')).toHaveCount(1);
  await expectInView(page);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Change target' })).toBeVisible();
  await page.keyboard.press('Escape');
  await passRings(page, bar);
  await expect(ringOn(page, '[data-tutorial="histogram"]')).toHaveCount(1);
  await expectInView(page);
  await bar.getByRole('button', { name: 'Show me' }).click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(ringOn(page, '[data-tutorial="graph"]')).toHaveCount(1);
  await expectInView(page);
  await scrollAway(page, false);
  await bar.getByRole('button', { name: 'Next' }).click();
  await expect(ringOn(page, '[role="tab"]')).toContainText('Timeline');
  await expectInView(page);
  await bar.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('tab', { name: /^Events/ }).click();
  await expect(ringOn(page, '[data-tutorial="events"]')).toHaveCount(1);
  await expectInView(page);
  await bar.getByRole('button', { name: 'Show me' }).click();
  await page.keyboard.press('Enter');
  await expect(bar.getByRole('heading', { name: 'Events' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(bar).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Tutorial complete' })).toBeVisible();
});
