import { describe, expect, it } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import type { FightReply } from '@/engine/protocol';
import { DEFAULT_BUILDS } from '@/shell/builds';
import { scenarioOf } from '@/shell/sharedWrites';
import { felarx as felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';

import {
  comparedScenarioOf,
  fightsDue,
  isSameList,
  medianAsks,
  withAnswers,
} from './comparedAnswers';

const { shared } = DEFAULT_BUILDS;
const felarx = {
  weaponId: 'felarx',
  modules: [],
  conditionals: { all: 'on', overrides: [] },
  elementOrder: [],
} as const;
const braton = { ...felarx, weaponId: 'braton' };

/** The shared settings in each mode, one object each, as the builds' state keeps them. */
const SHARED = {
  expected: { ...shared, mode: 'expected' },
  montecarlo: { ...shared, mode: 'montecarlo' },
} as const;

const entriesIn = (mode: Scenario['mode']) => {
  const on = SHARED[mode];
  return [
    { id: '1', scenario: comparedScenarioOf(on, felarx, library) },
    { id: '2', scenario: comparedScenarioOf(on, braton, library) },
  ];
};

const fought: FightReply = { status: 'simulated', result: felarxFight.fight };

const notKept = () => false;

describe('comparedScenarioOf', () => {
  it('gives the same scenario while the build, the shared settings and the library are', () => {
    const scenario = comparedScenarioOf(shared, felarx, library);
    expect(comparedScenarioOf(shared, felarx, library)).toBe(scenario);
    expect(comparedScenarioOf({ ...shared }, felarx, library)).not.toBe(scenario);
    expect(comparedScenarioOf(shared, felarx, { ...library })).not.toBe(scenario);
    expect(scenario).toEqual({ ...shared, build: felarx });
  });

  it('makes it as the build screen does, a melee build swinging as melee hits land', () => {
    const gram = { ...felarx, weaponId: 'gram-prime' };
    const scenario = comparedScenarioOf(shared, gram, library);
    expect(scenario).toEqual(scenarioOf(shared, gram, library));
    expect(scenario.aim).not.toEqual(shared.aim);
  });
});

describe('fightsDue', () => {
  it('fights every build in expected value until each is answered', () => {
    const entries = entriesIn('expected');
    expect(fightsDue(entries, { fought: new Map(), asked: [], isKept: notKept }).due).toEqual(
      entries,
    );
    const one = withAnswers(new Map(), entries.slice(0, 1), [fought]);
    expect(fightsDue(entries, { fought: one, asked: [], isKept: notKept }).due).toEqual(
      entries.slice(1),
    );
  });

  it('waits for Run in Monte Carlo once Monte Carlo fights are in, out of date till then', () => {
    const before = entriesIn('montecarlo');
    const kept = withAnswers(new Map(), before, [fought, fought]);
    const after = before.map(({ id, scenario }) => ({ id, scenario: { ...scenario, seed: 2 } }));
    const plan = fightsDue(after, { fought: kept, asked: [], isKept: notKept });
    expect(plan).toMatchObject({ due: [], asked: [], isOutOfDate: true });
    const asked = after.map(({ scenario }) => scenario);
    expect(fightsDue(after, { fought: kept, asked, isKept: notKept }).due).toEqual(after);
  });

  it('fights a kept fight at once', () => {
    const entries = entriesIn('expected');
    expect(fightsDue(entries, { fought: new Map(), asked: [], isKept: () => true }).isKept).toBe(
      true,
    );
    expect(fightsDue(entries, { fought: new Map(), asked: [], isKept: notKept }).isKept).toBe(
      false,
    );
  });
});

it('keeps each build’s newest answer, and tells lists of the same scenarios apart', () => {
  const entries = entriesIn('expected');
  const first = withAnswers(new Map(), entries, ['a', 'b']);
  expect(
    [...withAnswers(first, entries.slice(1), ['c']).values()].map(({ reply }) => reply),
  ).toEqual(['a', 'c']);
  expect(isSameList(entries, entriesIn('expected'))).toBe(true);
  expect(isSameList(entries, entriesIn('montecarlo'))).toBe(false);
});

it('asks for the median run of each Monte Carlo fight in', () => {
  const entries = entriesIn('montecarlo');
  const kept = withAnswers(new Map(), entries.slice(0, 1), [fought]);
  const median = felarxFight.fight.spread?.picks.median;
  expect(median).toBeDefined();
  expect(medianAsks(entries, kept)).toEqual([
    { id: '1', scenario: { ...entries[0]?.scenario, run: median } },
  ]);
});
