import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { simulateNow } from '@/engine/evaluateNow';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';

import { RunsSection } from './RunsSection';

const drawn = { ...felarxFight, runs: 20 };
const fight = simulateNow(drawn, library);
const picks = fight.spread?.picks;

const pressed = () =>
  screen
    .getAllByRole('radio')
    .filter((radio) => radio.getAttribute('aria-checked') === 'true')
    .map(({ textContent }) => textContent);

/** The section with the run picked kept, as the screen keeps it. */
const Picking = () => {
  const [run, setRun] = useState<number>();
  return (
    <RunsSection
      library={library}
      scenario={drawn}
      fight={fight}
      onPick={setRun}
      {...(run === undefined ? {} : { run })}
    />
  );
};

it('picks the median run first, and the fastest when it is pressed', async () => {
  render(<Picking />);
  expect(pressed()).toEqual(['Median']);
  expect(screen.getByText(new RegExp(`^Run ${String((picks?.median ?? 0) + 1)}:`))).toBeTruthy();
  await userEvent.click(screen.getByRole('radio', { name: 'Fastest' }));
  expect(pressed()).toEqual(['Fastest']);
  expect(screen.getByText(new RegExp(`^Run ${String((picks?.fastest ?? 0) + 1)}:`))).toBeTruthy();
});

it('names each source, crit tier and what was up', () => {
  render(<RunsSection library={library} scenario={drawn} fight={fight} />);
  expect(screen.getByRole('list', { name: 'Damage by source' }).textContent).toContain(
    'Direct hits',
  );
  expect(screen.getByRole('list', { name: 'Hits by crit tier' }).textContent).toMatch(
    /White|Yellow/,
  );
  expect(screen.getByRole('list', { name: 'Uptime' }).textContent).toContain('Galvanized Hell');
});

it('has single numbers and no run to pick in expected value', () => {
  const expected = { ...felarxFight, mode: 'expected' } as const;
  render(
    <RunsSection library={library} scenario={expected} fight={simulateNow(expected, library)} />,
  );
  expect(screen.getByRole('heading', { name: 'Expected fight' })).toBeTruthy();
  expect(screen.queryByRole('radio')).toBeNull();
  expect(screen.queryByRole('slider')).toBeNull();
  expect(screen.getByText('DPS')).toBeTruthy();
});
