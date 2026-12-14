import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Factor, HitTrace } from '@abacus/engine';

import { GUN_WORDS } from '@/format/attackWords';
import { formatMultiplier, formatPartial } from '@/format/numbers';
import { shotsOf } from '@/sample/shots';
import { libraryNameOf } from '@/testing/breakdowns';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { chainOf } from './chain';
import { factorWords } from './factors';
import { factorTableOf, groupsOf } from './pellets';
import { totalOf } from './shot';

/** A type's product of the factors: those for it, and those for every type. */
const productFor = (factors: readonly Factor[], type: string) =>
  factors
    .filter((factor) => factor.type === undefined || factor.type === type)
    .reduce((product, { value }) => product * value, 1);

const shots = (fight: typeof felarxMedianRun) => shotsOf(fight.trace).slice(0, 8);

describe.each([
  ['a drawn run', felarxMedianRun],
  ['expected value', felarxExpected],
])('in %s', (_, fight) => {
  it('puts every pellet in one group, and the groups add up to the shot', () => {
    for (const { hits } of shots(fight)) {
      const groups = groupsOf(hits, { nameOf: libraryNameOf, words: GUN_WORDS });
      const grouped = groups.flatMap((group) => group.hits);
      expect(grouped).toHaveLength(hits.length);
      expect(new Set(grouped)).toEqual(new Set(hits));
      const dealt = (all: readonly HitTrace[]) =>
        all.reduce((sum, hit) => sum + (hit.share ?? 1) * totalOf(hit), 0);
      expect(groups.reduce((sum, group) => sum + dealt(group.hits), 0)).toBeCloseTo(dealt(hits));
    }
  });

  it('shows each factor once, a row or at 1x, and the damage so far ends at what the pellet dealt', () => {
    for (const hit of shots(fight).flatMap(({ hits }) => hits)) {
      const { types, rows, ones } = chainOf(hit, libraryNameOf);
      const names = [...new Set(hit.factors.map(({ name }) => factorWords(name)))];
      expect([...rows.map(({ name }) => name), ...ones].toSorted()).toEqual(names.toSorted());
      const last = must(rows.at(-1), 'No row');
      expect(last.cells.map(({ sofar }) => sofar)).toEqual(
        types.map((type) => formatPartial(hit.perType.get(type) ?? 0)),
      );
      for (const row of rows.slice(1)) {
        const own = hit.factors.filter(({ name }) => factorWords(name) === row.name);
        const values = types.map((type) => formatMultiplier(productFor(own, type)));
        expect(row.cells.map(({ value }) => value)).toEqual(values);
      }
    }
  });
});

it('names a drawn group by its crit tier and part, and its pellets', () => {
  const [shot] = shotsOf(felarxMedianRun.trace);
  for (const group of groupsOf(must(shot, 'No shot').hits, {
    nameOf: libraryNameOf,
    words: GUN_WORDS,
  })) {
    expect(group.label).toMatch(/^(White|Yellow|Orange|Red( \d+)?) · (head|body)$/);
    expect(group.detail).toMatch(/^1 pellet · [\d,]+$|^\d+ pellets · [\d,]+ each$/);
  }
});

it('totals one pellet, and the group where it is more than one', () => {
  const groups = shotsOf(felarxMedianRun.trace).flatMap(({ hits }) =>
    groupsOf(hits, { nameOf: libraryNameOf, words: GUN_WORDS }),
  );
  const many = must(
    groups.find(({ hits }) => hits.length > 1),
    'No pellets alike',
  );
  const table = must(factorTableOf(many, { nameOf: libraryNameOf, words: GUN_WORDS }), 'No table');
  const one = totalOf(must(many.hits[0], 'No pellet'));
  expect(table.totals.map(({ label, all }) => [label, all])).toEqual([
    ['One pellet', formatPartial(one)],
    [`The ${String(many.hits.length)} alike`, formatPartial(one * many.hits.length)],
  ]);
});
