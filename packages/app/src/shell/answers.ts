import type { Scenario } from '@abacus/data/schema/scenario';

import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import { defined } from '@/ui/props';

import type { Builds } from './builds';
import { type Gains, gainsOf } from './modSlots';

/** A reply with the scenario it answers, so one for an older scenario isn't shown as this one's. */
export type Answer<T> = { readonly scenario: Scenario; readonly reply: T };

const replyTo = <T>(answer: Answer<T> | undefined, scenario: Scenario): T | undefined =>
  answer?.scenario === scenario ? answer.reply : undefined;

type Answers = {
  readonly evaluated: Answer<Reply> | undefined;
  readonly fought: Answer<FightReply> | undefined;
  readonly progress: Answer<number> | undefined;
  readonly gained: Answer<GainsReply> | undefined;
};

const NO_GAINS: Gains = new Map();

/** What each of the build's modules adds to its burst DPS, once both answers are in. */
const gainsIn = (scenario: Scenario, reply?: Reply, gains?: GainsReply): Gains => {
  if (reply?.status !== 'evaluated' || gains?.status !== 'gained') return NO_GAINS;
  const ids = scenario.build.modules.map(({ moduleId }) => moduleId);
  return gainsOf(ids, reply.result.burstDps, gains.bursts);
};

/** The answers to this scenario alone, none to an older one. */
export const answersTo = (scenario: Scenario, answers: Answers) => {
  const { evaluated, fought, progress, gained } = answers;
  const fight = replyTo(fought, scenario);
  const reply = replyTo(evaluated, scenario);
  return {
    gains: gainsIn(scenario, reply, replyTo(gained, scenario)),
    reply,
    fight: fight?.status === 'simulated' ? fight.result : undefined,
    done: replyTo(progress, scenario),
  };
};

/** The run settings the controls wrote, which every build shares. */
export const withRun = (shared: Builds['shared'], { mode, runs, seed }: Scenario) => ({
  ...shared,
  mode,
  ...defined({ runs, seed }),
});
