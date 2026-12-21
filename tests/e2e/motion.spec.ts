import { expect, test } from '@playwright/test';

/** Every animation started since the page began to load, kept on the page: specs have no DOM types. */
const KEEP_STARTED = `
  globalThis.started = [];
  document.addEventListener('animationstart', (event) => started.push(event.animationName));
`;

test('nothing is animated where reduced motion is asked for, as the suite does (ABA-628)', async ({
  page,
}) => {
  await page.addInitScript(KEEP_STARTED);
  await page.goto('/build');
  await expect(page.getByText('DoT DPS', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Tutorial' }).click();
  await expect(page.locator('[data-tutorial-ring]')).toHaveCount(1);
  await page.getByRole('button', { name: /^Change target/ }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Change target' });
  await dialog.getByRole('button', { name: 'Close' }).focus();
  // In, and done coming in: gone any sooner, its animation would never have started.
  await expect(page.locator('[role=tooltip]:not([data-entering])')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  expect(await page.evaluate('started')).toEqual([]);
});

test.describe('where motion is welcome', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('the tutorial’s ring pulses as each step starts, on the same control too (ABA-648)', async ({
    page,
  }) => {
    await page.addInitScript(`
      globalThis.pulsed = [];
      document.addEventListener('animationstart', ({ target }) => {
        if (target.matches('[data-tutorial-ring]')) pulsed.push(target.dataset.tutorial);
      });
    `);
    await page.goto('/build');
    await expect(page.getByText('DoT DPS', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Tutorial' }).click();
    const bar = page.getByRole('region', { name: 'Tutorial' });
    const pulsed: string[] = [];
    for (const control of ['target', 'results', 'mods', 'mods']) {
      pulsed.push(control);
      await expect.poll(() => page.evaluate('pulsed')).toEqual(pulsed);
      await bar.getByRole('button', { name: /^(Skip step|Next)$/ }).click();
    }
  });
});
