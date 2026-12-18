import type { Scenario } from '@abacus/data/schema/scenario';
import type { Dispatch, SetStateAction } from 'react';

import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import { defined } from '@/ui/props';

import type { Builds } from './builds';
import { type Gains, gainsOf } from './modSlots';

/** A reply with the scenario it answers, so one for an older scenario is known as such. */
export type Answer<T> = { readonly scenario: Scenario; readonly reply: T };

/** Each build tab's latest answer, so one tab's never stands in for another's (ABA-480). */
export type ByTab<T> = ReadonlyMap<string, Answer<T>>;

/** A scenario asked of the engine, and the tab whose answers keep its answer. */
export type Asking = { readonly scenario: Scenario; readonly tab: string };

/** Keeps a reply as its tab's latest answer: none, if a newer ask replaced it, keeps nothing. */
export const keepAnswer =
  <T>(set: Dispatch<SetStateAction<ByTab<T>>>, { scenario, tab }: Asking) =>
  (reply: T | undefined) => {
    if (reply !== undefined) set((all) => new Map(all).set(tab, { scenario, reply }));
  };

type Answers = {
  readonly evaluated: Answer<Reply> | undefined;
  readonly fought: Answer<FightReply> | undefined;
  readonly gained: Answer<GainsReply> | undefined;
};

const NO_GAINS: Gains['byId'] = new Map();

/** What each of the build's modules adds to its fight's DPS, as the scenario it answers had them. */
const gainsIn = (gained?: Answer<GainsReply>): Gains['byId'] => {
  if (gained?.reply.status !== 'gained') return NO_GAINS;
  const { dps, without } = gained.reply;
  return gainsOf(
    gained.scenario.build.modules.map(({ moduleId }) => moduleId),
    dps,
    without,
  );
};

const isOlder = (answer: Answer<unknown> | undefined, scenario: Scenario) =>
  answer !== undefined && answer.scenario !== scenario;

/**
 * The latest answers, each with whether it is to an older scenario: the screen keeps showing them,
 * marked out of date, until those to this one come.
 */
export const answersTo = (scenario: Scenario, answers: Answers) => {
  const { evaluated, fought, gained } = answers;
  return {
    reply: evaluated?.reply,
    answered: evaluated?.scenario,
    isStale: isOlder(evaluated, scenario),
    fight: fought?.reply.status === 'simulated' ? fought.reply.result : undefined,
    /** The scenario the fight is of, which the sample run fights again for one run. */
    fightScenario: fought?.scenario,
    isFightStale: isOlder(fought, scenario),
    gains: { byId: gainsIn(gained), isPending: gained?.scenario !== scenario },
  };
};

type Plan = {
  readonly fought: Answer<FightReply> | undefined;
  /** The scenario Run was last pressed on. */
  readonly asked: { readonly scenario: Scenario } | undefined;
  /** Whether the engine kept a fight of the scenario, which costs nothing to show. */
  readonly isKept: boolean;
};

/**
 * Whether a fight of the scenario is coming, whether one is in, and whether the one in is out of
 * date with none coming: in Monte Carlo, once a Monte Carlo fight is in, a change waits for Run,
 * unless the engine kept its fight (ABA-300). Expected value fights every change.
 */
const isOnDemand = (scenario: Scenario, fought: Answer<FightReply> | undefined) =>
  scenario.mode === 'montecarlo' && fought?.scenario.mode === 'montecarlo';

export const fightPlanOf = (scenario: Scenario, { fought, asked, isKept }: Plan) => {
  const isComing = !isOnDemand(scenario, fought) || isKept || asked?.scenario === scenario;
  const isAnswered = fought?.scenario === scenario;
  return { isComing, isAnswered, isOutOfDate: fought !== undefined && !isAnswered && !isComing };
};

/** How long a change waits before its fight runs: a rank stepped five times runs one fight. */
export const FIGHT_WAIT = 2000;

/** The firing modes of the last answer, which stands in only while it was for the same weapon. */
export const attacksOf = (
  { reply, answered }: Pick<ReturnType<typeof answersTo>, 'reply' | 'answered'>,
  { weaponId }: Scenario['build'],
) =>
  reply?.status === 'evaluated' && answered?.build.weaponId === weaponId
    ? reply.result.byAttack
    : undefined;

/** The shared settings with the target the dialog set: the enemy, where the shots go, and how far. */
export const withTarget = (shared: Builds['shared'], { enemy, aim, distance }: Scenario) => ({
  ...shared,
  enemy,
  aim,
  distance,
});

/** The run settings the controls wrote, which every build shares: the fight's length too (ABA-382). */
export const withRun = (shared: Builds['shared'], { mode, duration, runs, seed }: Scenario) => ({
  ...shared,
  mode,
  duration,
  ...defined({ runs, seed }),
});
