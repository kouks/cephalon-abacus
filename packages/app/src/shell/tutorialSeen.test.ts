import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';
import { expect, it } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';
import { felarxExpected, felarxRuns } from '@/testing/runs';

import { type Build, DEFAULT_BUILDS, withBuffs, withSlots } from './builds';
import { scenarioOf } from './sharedWrites';
import { seenOf } from './tutorialSeen';

const BARE = must(DEFAULT_BUILDS.builds[0], 'The screen starts with a build');

const screenOf = (shown: Build) => {
  const scenario = scenarioOf(DEFAULT_BUILDS.shared, shown.build, library);
  const attacks = evaluateNow(scenario, library).byAttack;
  return {
    shown,
    scenario,
    attacks,
    run: { fight: undefined, fightScenario: undefined, isFightOutOfDate: false },
  };
};

it('sees a Monte Carlo result only of the build as it is now', () => {
  const screen = screenOf(BARE);
  const hasRuns = (fight: SimulationResult | undefined, fightScenario: Scenario) =>
    seenOf({ ...screen, run: { ...screen.run, fight, fightScenario } }).hasRuns;
  expect(hasRuns(undefined, screen.scenario)).toBe(false);
  expect(hasRuns(felarxExpected, screen.scenario)).toBe(false);
  expect(hasRuns(felarxRuns, { ...screen.scenario })).toBe(false);
  expect(hasRuns(felarxRuns, screen.scenario)).toBe(true);
});

it('sees no conditional to set in what aiming or a buff’s own chip sets', () => {
  // Vicious Bond's companion hits are set on its chip, in Buffs and debuffs.
  const buffed = screenOf(withBuffs(BARE, [{ moduleId: 'vicious-bond' }]));
  expect(buffed.attacks[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches).toHaveLength(1);
  expect(seenOf(buffed)).toMatchObject({ hasConditionals: false, hasBuff: true });
  // Primary Compression counts while aiming, which Combat and effort sets.
  const aimed = screenOf(withSlots(BARE, { arcane: { moduleId: 'primary-compression' } }));
  expect(aimed.attacks[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches).not.toHaveLength(0);
  expect(seenOf(aimed)).toMatchObject({ hasConditionals: false, hasArcane: true });
  // While the engine works there is no saying, so the step keeps its words.
  expect(seenOf({ ...buffed, attacks: undefined }).hasConditionals).toBe(true);
});
