import { expect, it, vi } from 'vitest';

import { pickerOf, pickWordsOf } from './runPicks';

const spread = (
  each: readonly { damage: number; lasted: number; timeToKill?: number; died?: number }[],
) => ({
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
  expect(pickerOf(lived, { run: 1, onPick: vi.fn() }).options).toEqual([
    { id: 'fastest', label: 'Most damage', detail: 'Run 1 · 3,000 DPS' },
    { id: 'median', label: 'Median', detail: 'Run 2 · 2,000 DPS' },
    { id: 'slowest', label: 'Least damage', detail: 'Run 3 · 1,000 DPS' },
  ]);
  const killed = spread(lived.each.map((run, index) => ({ ...run, timeToKill: index + 4.5 })));
  expect(
    pickerOf(killed, { run: 1, onPick: vi.fn() }).options.map(
      ({ label, detail }) => `${label}: ${detail}`,
    ),
  ).toEqual([
    'Fastest kill: Run 1 · 4.5 s',
    'Median: Run 2 · 5.5 s',
    'Slowest kill: Run 3 · 6.5 s',
  ]);
});

it('chooses no card for a run picked from the histogram, and says so in its header', () => {
  const onPick = vi.fn();
  const picker = pickerOf(
    { ...lived, each: [...lived.each, { damage: 1, lasted: 1 }] },
    { run: 3, onPick },
  );
  expect(picker.value).toBeUndefined();
  picker.onChange('slowest');
  expect(onPick).toHaveBeenCalledWith(2);
  expect(pickWordsOf(lived, 3)).toBe('Picked from 200 runs');
  expect(pickWordsOf(lived, 0)).toBe('Most damage of 200 runs');
});

it('names a group’s cards by its time to clear, or by its dead where it wasn’t (ABA-598)', () => {
  const runs = spread([
    { damage: 3, lasted: 1, died: 18, timeToKill: 4.5 },
    { damage: 2, lasted: 1, died: 17 },
    { damage: 1, lasted: 1, died: 12 },
  ]);
  expect(pickerOf(runs, { run: 0, size: 18, onPick: vi.fn() }).options).toEqual([
    { id: 'fastest', label: 'Fastest clear', detail: 'Run 1 · 4.5 s' },
    { id: 'median', label: 'Median', detail: 'Run 2 · 17 of 18' },
    { id: 'slowest', label: 'Fewest killed', detail: 'Run 3 · 12 of 18' },
  ]);
  expect(pickWordsOf(runs, 2)).toBe('Fewest killed of 200 runs');
});
