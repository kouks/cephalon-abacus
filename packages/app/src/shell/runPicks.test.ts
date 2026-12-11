import { expect, it, vi } from 'vitest';

import { pickerOf, pickWordsOf } from './runPicks';

const spread = (each: readonly { damage: number; lasted: number; timeToKill?: number }[]) => ({
  runs: 200,
  seed: 1,
  killed: 0,
  dps: { mean: 1, p10: 1, median: 1, p90: 1 },
  timeToKill: {},
  each,
  picks: { fastest: 0, median: 1, slowest: 2 },
});

const lived = spread([
  { damage: 3000, lasted: 1 },
  { damage: 2000, lasted: 1 },
  { damage: 1000, lasted: 1 },
]);

it('names the cards by damage where the runs lived, and by time where they killed', () => {
  expect(pickerOf(lived, 1, vi.fn()).options).toEqual([
    { id: 'fastest', label: 'Most damage', detail: 'Run 1 · 3,000 DPS' },
    { id: 'median', label: 'Median', detail: 'Run 2 · 2,000 DPS' },
    { id: 'slowest', label: 'Least damage', detail: 'Run 3 · 1,000 DPS' },
  ]);
  const killed = spread(lived.each.map((run, index) => ({ ...run, timeToKill: index + 4.5 })));
  expect(
    pickerOf(killed, 1, vi.fn()).options.map(({ label, detail }) => `${label}: ${detail}`),
  ).toEqual([
    'Fastest kill: Run 1 · 4.5 s',
    'Median: Run 2 · 5.5 s',
    'Slowest kill: Run 3 · 6.5 s',
  ]);
});

it('chooses no card for a run picked from the histogram, and says so in its header', () => {
  const onPick = vi.fn();
  const picker = pickerOf({ ...lived, each: [...lived.each, { damage: 1, lasted: 1 }] }, 3, onPick);
  expect(picker.value).toBeUndefined();
  picker.onChange('slowest');
  expect(onPick).toHaveBeenCalledWith(2);
  expect(pickWordsOf(lived, 3)).toBe('Picked from 200 runs');
  expect(pickWordsOf(lived, 0)).toBe('Most damage of 200 runs');
});
