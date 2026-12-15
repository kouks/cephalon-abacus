import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS } from '@/format/attackWords';
import { formatPartial, formatShort } from '@/format/numbers';
import * as short from '@/graphs/ShortNumber/ShortNumber.css';
import { shotPanelOf } from '@/testing/breakdowns';
import { debilitateExpected, kohmRun, xataExpected } from '@/testing/hookRuns';
import { felarxMedianRun } from '@/testing/runs';

import { extraGroupsOf } from '../extras';
import { factorTableOf, groupsOf } from '../pellets';
import { tickGroupsOf, tickTableOf } from '../ticks';
import { ShotBreakdown } from './ShotBreakdown';

const breakdown = shotPanelOf(felarxMedianRun, 5).breakdown;
const groups = groupsOf(breakdown.pellets, { nameOf: breakdown.nameOf, words: GUN_WORDS });
const titleOf = (index: number) => must(groups.at(index), 'No pellets').title;

/** The first of the run's shots, numbered from 1, whose ticks are as asked. */
const shotWhere = (hasTicks: boolean) =>
  must(
    Array.from(
      { length: 12 },
      (_, index) => shotPanelOf(felarxMedianRun, index + 1).breakdown,
    ).find(({ pellets, nameOf }) => tickGroupsOf(pellets, nameOf).length > 0 === hasTicks),
    'No such shot',
  );

const cardsIn = () =>
  within(screen.getByRole('radiogroup', { name: 'The shot’s pellets, and the ticks it set off' }));

it('has a card for each kind of pellet, and shows the factors of the one picked', async () => {
  render(<ShotBreakdown {...breakdown} />);
  const cards = cardsIn();
  const ticks = tickGroupsOf(breakdown.pellets, breakdown.nameOf);
  expect(cards.getAllByRole('radio')).toHaveLength(groups.length + ticks.length);
  expect(screen.getByRole('heading', { name: titleOf(0) })).toBeTruthy();
  const last = cards.getAllByRole('radio').at(groups.length - 1);
  if (last !== undefined) await userEvent.click(last);
  expect(screen.getByRole('heading', { name: titleOf(-1) })).toBeTruthy();
  const table = screen.getByRole('table', { name: /^The pellet’s factors/ });
  expect(within(table).getByRole('rowheader', { name: 'One pellet' })).toBeTruthy();
});

it('sums the shot up beside them, and lists the warnings', () => {
  render(<ShotBreakdown {...breakdown} warnings={['Incarnon charge is left out.']} />);
  const aside = screen.getByRole('complementary', { name: 'The shot in all' });
  expect(aside.textContent).toContain(formatShort(breakdown.summary.total));
  expect(within(aside).getByRole('list', { name: 'Buffs as it fired' }).textContent).toContain(
    'Galvanized Hell',
  );
  expect(screen.getByRole('list', { name: 'Warnings' }).textContent).toBe(
    'Incarnon charge is left out.',
  );
});

// ABA-454: a long number would widen the dialog till it scrolls sideways.
it('shows a shot of a million or more as the graphs do, its unit muted', () => {
  render(<ShotBreakdown {...breakdown} summary={{ ...breakdown.summary, total: 27_801_678 }} />);
  const aside = screen.getByRole('complementary', { name: 'The shot in all' });
  expect(aside.textContent).toContain('27.8M damage');
  expect(aside.querySelector(`.${short.magnitude}`)?.textContent).toBe('M');
});

it('has a card for each DoT the shot set off, which shows its tick in place of a pellet', async () => {
  const shot = shotWhere(true);
  const [tick] = tickGroupsOf(shot.pellets, shot.nameOf);
  render(<ShotBreakdown {...shot} />);
  expect(cardsIn().getByText('Ticks')).toBeTruthy();
  await userEvent.click(
    cardsIn().getByRole('radio', { name: new RegExp(`^${must(tick, 'A tick').label},`) }),
  );
  expect(screen.getByRole('heading', { name: must(tick, 'A tick').title })).toBeTruthy();
  const table = screen.getByRole('table', { name: 'The tick’s factors' });
  expect(within(table).getByRole('rowheader', { name: /^Seed/ })).toBeTruthy();
  // The seed's parts (ABA-340): the hit's base damage, and the factors it kept.
  const seed = tickTableOf(must(tick, 'A tick'), shot.nameOf).rows.find(
    ({ name }) => name === 'Seed',
  );
  expect(seed?.from[0]).toMatch(/^The hit’s base damage, [\d,.]+/);
  expect(within(table).getByRole('rowheader', { name: /^Plus 1/ })).toBeTruthy();
  expect(within(table).getByRole('rowheader', { name: 'One tick' })).toBeTruthy();
  expect(within(table).queryByRole('columnheader', { name: 'All' })).toBeNull();
});

it('has no Ticks where the shot set off no DoT', () => {
  const shot = shotWhere(false);
  render(<ShotBreakdown {...shot} />);
  expect(cardsIn().queryByText('Ticks')).toBeNull();
  expect(cardsIn().getAllByRole('radio')).toHaveLength(
    groupsOf(shot.pellets, { nameOf: shot.nameOf, words: GUN_WORDS }).length,
  );
});

it('lists the 0-damage extra hit beside the pellets, and its tick’s faction again (T-110)', async () => {
  const shot = shotPanelOf(debilitateExpected, 1).breakdown;
  render(<ShotBreakdown {...shot} />);
  const fired = within(screen.getByRole('complementary', { name: 'The shot in all' }));
  expect(fired.getByText('Primary Debilitate · procs')).toBeTruthy();
  await userEvent.click(
    cardsIn().getByRole('radio', { name: /^Extra hit · Primary Debilitate, 0 damage · inflicts / }),
  );
  expect(screen.getByRole('table', { name: /^The extra hit’s factors/ })).toBeTruthy();
  const tick = must(
    tickGroupsOf(shot.pellets, shot.nameOf).find(({ dot }) => dot.extraFaction !== undefined),
    'A tick off the extra hit',
  );
  await userEvent.click(cardsIn().getByRole('radio', { name: new RegExp(`^${tick.label},`) }));
  const table = within(screen.getByRole('table', { name: 'The tick’s factors' }));
  const again = table.getByRole('rowheader', { name: /^Faction again, extra hit/ });
  expect(again.closest('tr')?.textContent).toContain('1.55x');
  const from = tickTableOf(tick, shot.nameOf).rows.find(({ name }) => name === again.textContent);
  expect(from?.from).toEqual([
    'Primary Debilitate put the proc on an extra hit',
    'Primed Bane of Orokin +55%',
  ]);
  const seed = table.getByRole('rowheader', { name: /^Seed/ });
  expect(seed.closest('tr')?.textContent).toContain(formatPartial(tick.dot.seed / 1.55));
  const made = tickTableOf(tick, shot.nameOf).rows.find(({ name }) => name === 'Seed');
  expect(made?.from[0]).toMatch(/^The hit’s base damage, [\d,.]+, with its faction 1\.55x/);
});

it('names the hooks that changed the shot, and the fields they changed, as it fired', () => {
  render(<ShotBreakdown {...shotPanelOf(kohmRun, 1).breakdown} />);
  const fired = within(screen.getByRole('complementary', { name: 'The shot in all' }));
  expect(fired.getByText('Kohm spool · multishot, status chance, ammo cost')).toBeTruthy();
});

it('lists what an extra hit’s base damage is made of, the hit’s faction among it (ABA-418)', async () => {
  const shot = shotPanelOf(xataExpected, 1).breakdown;
  render(<ShotBreakdown {...shot} />);
  await userEvent.click(cardsIn().getByRole('radio', { name: /^Extra hit · Xata's Whisper,/ }));
  expect(screen.getByRole('rowheader', { name: /^Base damage/ })).toBeTruthy();
  const [extra] = extraGroupsOf(shot.extras, shot.nameOf);
  const table = factorTableOf(must(extra, 'The extra hits'), {
    nameOf: shot.nameOf,
    words: GUN_WORDS,
  });
  expect(table?.rows.find(({ name }) => name === 'Base damage')?.from).toEqual([
    expect.stringMatching(/^The hit’s base damage, [\d,.]+$/),
    expect.stringMatching(/^Its damage types summed, [\d.]+x$/),
    'Faction 1.55x',
    "Xata's Whisper 37.7%",
  ]);
});
