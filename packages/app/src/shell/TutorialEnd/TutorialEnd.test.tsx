import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';
import { render, screen, waitFor, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import type { FightReply } from '@/engine/protocol';
import { felarxFight } from '@/testing/fight';
import { clemRuns, felarxRuns } from '@/testing/runs';
import { STEPS } from '@/tutorial/steps';
import type { Outcome } from '@/tutorial/tutorial';

import { bareOf } from '../bareFight';
import { DEFAULT_BUILDS } from '../builds';
import { TutorialEnd } from './TutorialEnd';

const shown = must(DEFAULT_BUILDS.builds[0], 'The screen starts with a build');

/** Passed but for the step of this title, if any, which was skipped. */
const overWithout = (skipped?: string) => ({
  isOn: false,
  passed: STEPS.map(({ title }): Outcome => (title === skipped ? 'skipped' : 'done')),
});

const endOn = (fightScenario: Scenario | undefined, skipped?: string) => {
  const result = { [JSON.stringify(felarxFight)]: felarxRuns };
  const simulate = vi.fn((scenario: unknown): Promise<FightReply> =>
    Promise.resolve({ status: 'simulated', result: result[JSON.stringify(scenario)] ?? clemRuns }),
  );
  const end = (of: Scenario | undefined, isFightOutOfDate = false) => (
    <TutorialEnd
      engine={{ simulate }}
      screen={{
        shown,
        scenario: felarxFight,
        attacks: undefined,
        run: { fight: undefined, fightScenario: of, isFightOutOfDate },
      }}
      tutorial={overWithout(skipped)}
      next={[]}
      onClose={vi.fn()}
    />
  );
  const { rerender } = render(end(fightScenario));
  return { simulate, show: (of?: Scenario, isLate?: boolean) => rerender(end(of, isLate)) };
};

const cells = (name: string) =>
  within(screen.getByRole('row', { name: new RegExp(`^${name}`) }))
    .getAllByRole('cell')
    .map(({ textContent }) => textContent);

it('fights the build, then the bare weapon, and shows the two side by side', async () => {
  const { simulate } = endOn(felarxFight);
  expect(cells('DPS')).toEqual(['Running', 'Running']);
  await waitFor(() => {
    expect(screen.getByRole('table').getAttribute('aria-busy')).toBe('false');
  });
  expect(simulate.mock.calls).toEqual([[felarxFight], [bareOf(felarxFight)]]);
  expect(screen.getByRole('columnheader', { name: 'Bare Felarx' })).toBeDefined();
  const [bare, yours] = cells('Time to kill');
  expect(bare).toMatch(/^None in/);
  expect(yours).toMatch(/^[\d.]+ s$/);
});

it('waits for the screen’s own fight while one is coming, not where one waits for Run', async () => {
  const { simulate, show } = endOn(undefined);
  show({ ...felarxFight });
  expect(simulate).not.toHaveBeenCalled();
  show({ ...felarxFight }, true);
  await waitFor(() => {
    expect(simulate).toHaveBeenCalledTimes(2);
  });
});

it('ticks the parts with no step skipped', () => {
  endOn(undefined, 'Add an arcane');
  const parts = within(screen.getByRole('list', { name: 'Parts done' })).getAllByRole('listitem');
  expect(parts.map((part) => part.querySelector('svg') !== null)).toEqual([
    ...[true, false, true, true, true],
  ]);
  expect(parts[1]?.textContent).toBe('Mods, not all of it');
});
