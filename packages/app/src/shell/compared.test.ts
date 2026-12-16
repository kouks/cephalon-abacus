import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { type Build, DEFAULT_BUILDS } from './builds';
import {
  baselineOf,
  type Compared,
  comparedOf,
  comparing,
  keptCompared,
  withBaseline,
} from './compared';

const buildOf = (id: string): Build => ({
  ...must(DEFAULT_BUILDS.builds[0], 'a default build'),
  id,
});

const buildsOf = (count: number) => Array.from({ length: count }, (_, i) => buildOf(String(i + 1)));

const idsOf = (compared?: Compared) =>
  comparedOf({ builds: buildsOf(8), ...(compared !== undefined && { compared }) }).map(
    ({ build }) => build.id,
  );

describe('the builds compared', () => {
  it('are, with none picked, the first six, each with its colour, the first the baseline', () => {
    const all = comparedOf({ builds: buildsOf(8) });
    expect(idsOf()).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(all.map(({ colour }) => colour)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(baselineOf({ builds: buildsOf(8) })?.build.id).toBe('1');
  });

  it('take the free colours in order, and keep theirs as the picks change (ABA-486)', () => {
    const first = comparing(['1', '3', '5']);
    expect(first.colours).toEqual({ 1: 0, 3: 1, 5: 2 });
    expect(comparing(['3', '4', '5', '6'], first).colours).toEqual({ 3: 1, 4: 0, 5: 2, 6: 3 });
  });

  it('follow tab order, not the order they were picked in', () => {
    expect(idsOf(comparing(['4', '2']))).toEqual(['2', '4']);
  });

  it('keep the baseline while it is compared, and hand it to the first when it leaves', () => {
    const builds = buildsOf(4);
    const { compared } = withBaseline({ builds, compared: comparing(['1', '3']) }, '3');
    expect(compared.baseline).toBe('3');
    expect(comparing(['1', '3', '4'], compared).baseline).toBe('3');
    const without = comparing(['1', '4'], compared);
    expect(without.baseline).toBeUndefined();
    expect(baselineOf({ builds, compared: without })?.build.id).toBe('1');
    expect(withBaseline({ builds, compared }, '2').compared.baseline).toBe('3');
  });
});

describe('the builds compared, as kept', () => {
  it('lose builds that are gone, and fall back to the first six where too few are left', () => {
    const builds = buildsOf(3);
    const kept = { colours: { 1: 0, 3: 2, 9: 1 }, baseline: '9' };
    expect(keptCompared({ builds, compared: kept })).toEqual({ colours: { 1: 0, 3: 2 } });
    const few = { colours: { 1: 0, 9: 1 }, baseline: '1' };
    expect(keptCompared({ builds, compared: few })).toBeUndefined();
    const one = { colours: { 1: 0 }, baseline: '1' };
    expect(keptCompared({ builds: builds.slice(0, 1), compared: few })).toEqual(one);
  });
});
