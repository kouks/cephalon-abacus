import type { Scenario } from '@abacus/data/schema/scenario';
import type { AttackMetrics, SimulationResult } from '@abacus/engine';

import type { Seen, Sights } from '@/tutorial/step';

import type { Build } from './builds';

/** The build on screen, and what the engine makes of it. */
export type OnScreen = {
  readonly shown: Build;
  readonly scenario: Scenario;
  /** Absent while the engine works on a new weapon. */
  readonly attacks: readonly AttackMetrics[] | undefined;
  readonly run: {
    readonly fight: SimulationResult | undefined;
    /** The scenario the fight is of, an older one until a fight of this one is in. */
    readonly fightScenario: Scenario | undefined;
    /** The fight is of an older build, and none is coming until Run. */
    readonly isFightOutOfDate: boolean;
  };
};

/** Whether the Conditionals tab has a row with a control: aiming and a buff's chip set the rest. */
const hasConditionals = ({ shown, attacks }: OnScreen) => {
  if (attacks === undefined) return true;
  const buffs = (shown.buffs ?? []).map(({ moduleId }) => moduleId);
  const switches = attacks[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches ?? [];
  return switches.some(
    ({ trigger, source }) => trigger !== 'whileAiming' && !buffs.includes(source.id),
  );
};

/** What the tutorial's steps read of the build and its fight. */
export const seenOf = (screen: OnScreen): Omit<Seen, keyof Sights> => {
  const { shown, scenario, run } = screen;
  const { all, overrides } = shown.build.conditionals;
  return {
    mods: Object.keys(shown.slots).filter((slot) => slot !== 'arcane').length,
    hasArcane: shown.slots['arcane'] !== undefined,
    hasConditionals: hasConditionals(screen),
    isConditionalSet: all !== 'on' || overrides.length > 0,
    hasBuff: (shown.buffs ?? []).length > 0,
    isMonteCarlo: scenario.mode === 'montecarlo',
    hasRuns: run.fight?.spread !== undefined && run.fightScenario === scenario,
  };
};
