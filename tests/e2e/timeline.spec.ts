import { expect, test } from '@playwright/test';

/** 200 Monte Carlo runs take several seconds in the Worker on a slow CI runner. */
const RUNS_DONE = { timeout: 30_000 };

test('the timeline’s cursor is under the pointer, and gone beside the plot', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The cursor follows a mouse.');
  await page.goto('/build');
  const sample = page.getByRole('region', { name: /^Run \d+$/ });
  await sample.getByRole('tab', { name: /^Timeline/ }).click(RUNS_DONE);
  // A lane fills its row's plot; the line is the slider's thumb, two elements over its input.
  const lane = sample.getByRole('img', { name: /magazine/ }).first();
  const line = sample.getByRole('slider', { name: 'Time' }).locator('xpath=../..');
  await lane.scrollIntoViewIfNeeded();
  const plot = (await lane.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  // Half an arrow key's step past the middle, where a line snapped to the steps would stand off.
  const x = plot.x + plot.width * (0.5 + 1 / 400);
  await page.mouse.move(x, plot.y + plot.height / 2);
  await expect(line).toHaveCSS('opacity', '1');
  const box = (await line.boundingBox()) ?? { x: 0, width: 0 };
  expect(Math.abs(box.x + box.width / 2 - x)).toBeLessThan(1);
  // In the value column, past the plot's end, there is no moment to read.
  await page.mouse.move(plot.x + plot.width + 10, plot.y + plot.height / 2);
  await expect(line).toHaveCSS('opacity', '0');
});
