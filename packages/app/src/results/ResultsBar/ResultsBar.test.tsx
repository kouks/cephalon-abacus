import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { formatDamage } from '@/format/numbers';
import { groupFight } from '@/testing/groupFight';
import { lancerFight, magnetizeFight, resultsOf } from '@/testing/results';

import { ResultsBar } from './ResultsBar';

const { result, fight } = resultsOf(lancerFight);

/** What the fight leaves out too, so the bar counts it (ABA-462). */
const stance = { code: 'leftOut', attackId: 'normal', what: 'statusMultiplier' } as const;

it('shows each metric and opens what is left out by keyboard', async () => {
  const handleShowLeftOut = vi.fn();
  render(
    <ResultsBar
      result={{ ...result, warnings: [...result.warnings, stance] }}
      fight={fight}
      onShowWarnings={vi.fn()}
      onShowLeftOut={handleShowLeftOut}
    />,
  );
  for (const label of ['DPS', 'DoT DPS', 'Time to kill']) {
    expect(screen.getByText(label)).toBeTruthy();
  }
  screen.getByRole('button', { name: /left out/ }).focus();
  await userEvent.keyboard('{Enter}');
  expect(handleShowLeftOut).toHaveBeenCalledOnce();
});

it('opens what is left out on the open assumptions the build and its fight read', async () => {
  const handleShowLeftOut = vi.fn();
  const magnetize = resultsOf(magnetizeFight);
  render(
    <ResultsBar
      result={magnetize.result}
      fight={magnetize.fight}
      onShowWarnings={vi.fn()}
      onShowLeftOut={handleShowLeftOut}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Show 1 assumed' }));
  expect(handleShowLeftOut).toHaveBeenCalledOnce();
});

it('shows no assumed button where every rule read is confirmed', () => {
  render(
    <ResultsBar result={result} fight={fight} onShowWarnings={vi.fn()} onShowLeftOut={vi.fn()} />,
  );
  expect(screen.queryByRole('button', { name: /assumed/ })).toBeNull();
  // Its spool-up: the per-shot maths leaves it out, the fight counts it.
  expect(result.warnings.map((warning) => warning.code)).toContain('leftOut');
  expect(screen.queryByRole('button', { name: /left out/ })).toBeNull();
});

it('shows where the middle 80% of the runs came out, in full on keyboard focus', async () => {
  const drawn = resultsOf({ ...lancerFight, mode: 'montecarlo', runs: 20 });
  const { p10, p90 } = drawn.fight.spread?.dps ?? { p10: 0, p90: 0 };
  render(<ResultsBar {...drawn} onShowWarnings={vi.fn()} onShowLeftOut={vi.fn()} />);
  await userEvent.tab();
  const strip = screen.getAllByRole('button', { name: /the middle 80% of 20 runs$/ })[0];
  expect(strip).toBe(document.activeElement);
  expect((await screen.findByRole('tooltip')).textContent).toBe(
    `The middle 80% of 20 runs${formatDamage(p10)} to ${formatDamage(p90)}`,
  );
});

it('waits for Run on every metric while the fight is of an older build', () => {
  render(
    <ResultsBar
      result={result}
      fight={fight}
      isFightOutOfDate
      onShowWarnings={vi.fn()}
      onShowLeftOut={vi.fn()}
    />,
  );
  expect(screen.getAllByText('Waits for Run')).toHaveLength(3);
  expect(screen.getAllByText('—')).toHaveLength(3);
});

it('leaves each metric’s strip and note out while folded on scroll (ABA-476)', () => {
  const drawn = resultsOf({ ...lancerFight, mode: 'montecarlo', runs: 20 });
  const strips = /the middle 80% of 20 runs$/;
  const { rerender } = render(
    <ResultsBar {...drawn} onShowWarnings={vi.fn()} onShowLeftOut={vi.fn()} />,
  );
  expect(screen.getAllByRole('button', { name: strips }).length).toBeGreaterThan(0);
  expect(screen.getByText(/% kill/)).toBeTruthy();
  rerender(<ResultsBar {...drawn} isFolded onShowWarnings={vi.fn()} onShowLeftOut={vi.fn()} />);
  expect(screen.queryAllByRole('button', { name: strips })).toEqual([]);
  expect(screen.queryByText(/% kill/)).toBeNull();
  expect(screen.getByText('Time to kill')).toBeTruthy();
});

it('shows how many of a battle group died where most runs didn’t clear it (ABA-577)', async () => {
  const drawn = resultsOf({ ...groupFight, duration: 10 });
  render(<ResultsBar {...drawn} onShowWarnings={vi.fn()} onShowLeftOut={vi.fn()} />);
  const cell = screen.getByText('Time to clear').parentElement;
  expect(cell?.textContent).toMatch(/^Time to clear17 of 18 killed16 to 18.*40% cleared$/);
  // Past the strip of the DPS.
  await userEvent.tab();
  await userEvent.tab();
  expect((await screen.findByRole('tooltip')).textContent).toBe(
    'The middle 80% of 10 runs16 to 18 killed',
  );
});
