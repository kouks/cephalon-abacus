import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { tickGroupsOf, tickTableOf } from '@/breakdown/ticks';
import { setOffRows } from '@/breakdown/shot';
import { logOf } from '@/sample/eventLog';
import { shotSummaryOf } from '@/sample/shotSummary';
import { shotsOf } from '@/sample/shots';
import { fightOf } from '@/testing/fight';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { MELEE_WORDS } from './attackWords';

/** Two of a scythe's heavy attacks at a dummy, which force a Slash each, in expected value. */
const heavies = (weaponId: string) =>
  fightOf({
    ...scenarioOf({ weaponId, attackId: 'heavy' }),
    ...{ duration: 4, mode: 'expected' as const },
  }).fight;

const nameOf = (id: string) => library.statuses.get(id)?.name ?? id;

/** What the app says of the first heavy attack's Slash. */
const saidOf = (weaponId: string) => {
  const fight = heavies(weaponId);
  const shot = must(shotsOf(fight.trace)[0], 'The first heavy attack');
  const group = must(
    tickGroupsOf(shot.hits, nameOf).find(({ dot }) => dot.status === 'bleed'),
    'Its Slash',
  );
  const words = { library, words: MELEE_WORDS };
  return {
    group: group.detail,
    totals: tickTableOf(group, nameOf).totals.map(({ label }) => label),
    ticks: setOffRows(shot.hits, nameOf).find(({ status }) => status === nameOf('bleed'))?.ticks,
    dot: shotSummaryOf(shot, words).dots.find(({ id }) => id === 'bleed')?.detail,
    log: logOf({ fight, ...words }).rows.find(({ kind }) => kind === 'ticks:bleed')?.what,
  };
};

const wordsOf = (weaponId: string) => {
  const { group, totals, ticks, dot, log } = saidOf(weaponId);
  const counts = [group, dot].map((said) => said?.replace(/^.* a tick\W+/, ''));
  return { counts, totals, ticks, log: log?.replace(/^[\d.]+ stacks?/, 'stacks') };
};

/** Its 6 s is 7.8 s with Harmonic Resonance on, as its conditionals are by default (ABA-667). */
it('shows the Slash of a Harmony’s heavy attack as one tick (ABA-660)', () => {
  expect(wordsOf('harmony')).toEqual({
    counts: ['1 tick', '1 tick'],
    totals: ['One tick', 'The 7 ticks, at once'],
    ticks: '1',
    log: 'stacks, all their ticks at once',
  });
});

it('shows any other scythe’s ticks as they come', () => {
  expect(wordsOf('hate')).toEqual({
    counts: ['6 ticks', '6 ticks'],
    totals: ['One tick', 'The 6 ticks'],
    ticks: '6',
    log: 'stacks',
  });
});
