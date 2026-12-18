import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import type { Engine } from '@/engine/connectEngine';
import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import { type Answer, fightPlanOf } from '@/shell/answers';
import type { Builds } from '@/shell/builds';
import { scenarioOf } from '@/shell/sharedWrites';

/** A compared build's id and the scenario it fights in. */
export type Entry = { readonly id: string; readonly scenario: Scenario };

/** Each compared build's latest answer, by its id. */
export type ById<T> = ReadonlyMap<string, Answer<T>>;

type Made = { readonly library: Library; readonly scenario: Scenario };

const scenarios = new WeakMap<Builds['shared'], WeakMap<Scenario['build'], Made>>();

/**
 * A build's scenario as the build screen makes it (`scenarioOf`), the same object while its build,
 * the comparison's settings and the library are, as the engine's answers are matched to the scenario
 * they answer, and a fight kept from the build's own tab is found.
 */
export const comparedScenarioOf = (
  settings: Builds['shared'],
  build: Scenario['build'],
  library: Library,
): Scenario => {
  const byBuild = scenarios.get(settings) ?? new WeakMap<Scenario['build'], Made>();
  scenarios.set(settings, byBuild);
  const made = byBuild.get(build);
  if (made?.library === library) return made.scenario;
  const scenario = scenarioOf(settings, build, library);
  byBuild.set(build, { library, scenario });
  return scenario;
};

/** One kind of answer the Compare page has in, by build, kept with the engine it came from. */
export type Kept<T> = WeakMap<Engine, ById<T>>;

/**
 * What the Compare page has in, kept with the engine as well as in its state: the page is gone
 * while a build tab is shown, and coming back it asks only for what changed there (ABA-561, ABA-580).
 */
export const KEPT = {
  evaluated: new WeakMap<Engine, ById<Reply>>(),
  gained: new WeakMap<Engine, ById<GainsReply>>(),
  fought: new WeakMap<Engine, ById<FightReply>>(),
  runs: new WeakMap<Engine, ById<FightReply>>(),
};

/** The entries whose answer isn't to their scenario now, or who have none: those to ask for. */
export const unanswered = <T>(entries: readonly Entry[], answers: ById<T> | undefined) =>
  entries.filter(({ id, scenario }) => answers?.get(id)?.scenario !== scenario);

/** The answers kept, with these, each to its entry's scenario. */
export const withAnswers = <T>(
  kept: ById<T>,
  entries: readonly Entry[],
  replies: readonly T[],
): ById<T> =>
  new Map([
    ...kept,
    ...entries.flatMap(({ id, scenario }, index) => {
      const reply = replies[index];
      return reply === undefined ? [] : [[id, { scenario, reply }] as const];
    }),
  ]);

type Plan = {
  readonly fought: ById<FightReply>;
  /** The scenarios Run was last pressed on. */
  readonly asked: readonly Scenario[];
  readonly isKept: (scenario: Scenario) => boolean;
};

/**
 * Which builds' fights are coming, as the build screen's are (`fightPlanOf`): `due` those not in
 * yet, `asked` every one Run would fight; and whether any fight in is out of date.
 */
export const fightsDue = (entries: readonly Entry[], { fought, asked, isKept }: Plan) => {
  const plans = entries.map((entry) => ({
    entry,
    ...fightPlanOf(entry.scenario, {
      fought: fought.get(entry.id),
      asked: asked.includes(entry.scenario) ? { scenario: entry.scenario } : undefined,
      isKept: isKept(entry.scenario),
    }),
  }));
  const coming = plans.filter(({ isComing }) => isComing).map(({ entry }) => entry);
  const due = plans.filter(({ isComing, isAnswered }) => isComing && !isAnswered);
  return {
    due: due.map(({ entry }) => entry),
    asked: coming,
    /** Every fight due was kept: they cost nothing, so they don't wait. */
    isKept: due.every(({ entry }) => isKept(entry.scenario)),
    isOutOfDate: plans.some(({ isOutOfDate }) => isOutOfDate),
  };
};

/** A build's fight, if the engine fought it. */
export const foughtOf = (answer: Answer<FightReply> | undefined): SimulationResult | undefined =>
  answer?.reply.status === 'simulated' ? answer.reply.result : undefined;

/** The run of a Monte Carlo fight that the graphs draw in full: its median, by its time to kill. */
export const medianOf = (answer: Answer<FightReply> | undefined): Scenario | undefined => {
  const median = foughtOf(answer)?.spread?.picks.median;
  return answer === undefined || median === undefined
    ? undefined
    : { ...answer.scenario, run: median };
};

/** The first build's weapon: the target and run show its scenario, so its aim is the one they write. */
export const firstWeapon = (entries: readonly Entry[], library: Library) =>
  library.weapons.get(entries[0]?.scenario.build.weaponId ?? '');

/** Whether two lists are of the same builds in the same scenarios. */
export const isSameList = (a: readonly Entry[], b: readonly Entry[]) =>
  a.length === b.length &&
  a.every((entry, index) => entry.id === b[index]?.id && entry.scenario === b[index].scenario);

/** Each Monte Carlo fight's median run to fight again in full, by its build. */
export const medianAsks = (entries: readonly Entry[], fought: ById<FightReply>): readonly Entry[] =>
  entries.flatMap(({ id }) => {
    const scenario = medianOf(fought.get(id));
    return scenario === undefined ? [] : [{ id, scenario }];
  });
