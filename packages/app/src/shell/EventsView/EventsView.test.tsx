import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS } from '@/format/attackWords';
import { formatShort } from '@/format/numbers';
import { DEFAULT_LOG_KINDS, logOf } from '@/sample/eventLog';
import type { LogKind } from '@/sample/eventRows';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { felarxMedianRun as fight } from '@/testing/runs';

import { EventsView } from './EventsView';

const log = logOf({ fight, library, words: GUN_WORDS });
const groupLog = logOf({ fight: groupMedianRun, library, words: GUN_WORDS });

/** The view with its kinds kept, as the sample run keeps them. */
const Events = ({ run = fight, shown = log }) => {
  const [kinds, setKinds] = useState<readonly LogKind[]>(DEFAULT_LOG_KINDS);
  return (
    <EventsView
      words={GUN_WORDS}
      fight={run}
      library={library}
      log={shown}
      onWindow={vi.fn()}
      shown={[]}
      kinds={kinds}
      onToggleKind={(kind, isShown) =>
        setKinds(isShown ? [...kinds, kind] : kinds.filter((each) => each !== kind))
      }
    />
  );
};

const table = () => screen.getByRole('table', { name: 'Events in the window' });
const bodyRows = () => within(table()).getAllByRole('row').slice(1, -1);

it('shows each kind of event by its toggle, the ticks only once asked for', async () => {
  render(<Events />);
  const ticks = log.rows.filter(({ kind }) => kind === 'ticks:bleed').length;
  const shown = log.rows.length - ticks;
  expect(bodyRows()).toHaveLength(shown);
  expect(
    screen.getByText(`${String(shown)} of ${String(log.rows.length)} events in the whole run`),
  ).toBeTruthy();
  const bleed = screen.getByRole('button', { name: `Bleed ticks ${String(ticks)}` });
  expect(bleed.getAttribute('aria-pressed')).toBe('false');
  await userEvent.click(bleed);
  expect(bodyRows()).toHaveLength(log.rows.length);
  const shots = log.rows.filter(({ kind }) => kind === 'shots').length;
  await userEvent.click(screen.getByRole('button', { name: `Shots ${String(shots)}` }));
  expect(bodyRows()).toHaveLength(log.rows.length - shots);
  expect(within(table()).queryByRole('button', { name: 'Shot 1' })).toBeNull();
});

it('opens a shot to its pellets, each with its crit tier, damage by type and what it inflicted', async () => {
  render(<Events />);
  const inflicts = (each: (typeof log.rows)[number]) =>
    each.kind === 'shots' &&
    (each.children ?? []).some(({ stacks }) => stacks.some((one) => one.startsWith('Inflicts ')));
  const shot = must(log.rows.find(inflicts), 'a shot that inflicts a status');
  const pellets = shot.children ?? [];
  const before = bodyRows().length;
  const button = within(table()).getByRole('button', { name: shot.label });
  expect(button.getAttribute('aria-expanded')).toBe('false');
  await userEvent.click(button);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(bodyRows()).toHaveLength(before + pellets.length);
  const first = within(table()).getByRole('rowheader', { name: 'Pellet 1' }).closest('tr');
  expect(first?.textContent).toContain(pellets[0]?.what ?? 'none');
  await userEvent.click(button);
  expect(bodyRows()).toHaveLength(before);
});

it('names the enemy of a group’s kills in a column of its own, behind its toggle (ABA-599)', async () => {
  const { unmount } = render(<Events />);
  expect(within(table()).queryByRole('columnheader', { name: 'Enemy' })).toBeNull();
  unmount();
  render(<Events run={groupMedianRun} shown={groupLog} />);
  // The hits' damage is as the game shows it, so the total says it leaves overkill out (ABA-600).
  const total = screen.getByRole('rowheader', { name: /overkill left out$/ }).closest('tr');
  expect(total?.textContent).toContain(formatShort(groupMedianRun.direct));
  expect(within(table()).getByRole('columnheader', { name: 'Enemy' })).toBeTruthy();
  const kills = within(table()).getAllByRole('row', { name: /Kill/ });
  expect(kills[0]?.textContent).toMatch(/Kill(Heavy Gunner Eximus|Bombard|Lancer) \d+By a hit/);
  await userEvent.click(screen.getByRole('button', { name: /^Targets and kills \d+$/ }));
  expect(within(table()).queryByRole('row', { name: /Kill/ })).toBeNull();
});
