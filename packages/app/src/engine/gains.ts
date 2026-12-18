import type { Scenario } from '@abacus/data/schema/scenario';
import type { Totals } from '@abacus/engine';

import type { DpsReply, GainsReply, Problem } from './protocol';

/** A fight's DPS: (direct + DoT) ÷ how long it lasted. None for one over at 0 s, a kill with the first shot. */
export const dpsOf = ({ direct, dot, lasted }: Totals) =>
  lasted > 0 ? (direct + dot) / lasted : undefined;

/** The build, then the build without each of its modules in turn: the fights of its gains (ABA-462). */
export const gainScenarios = (scenario: Scenario): readonly Scenario[] => [
  scenario,
  ...scenario.build.modules.map((_module, index) => ({
    ...scenario,
    build: {
      ...scenario.build,
      modules: scenario.build.modules.filter((_other, at) => at !== index),
    },
  })),
];

/** The gains from those fights' replies, in that order, or the first problem among them. */
export const gainsFrom = (replies: readonly DpsReply[]): GainsReply => {
  const problem = replies.find((reply): reply is Problem => reply.status !== 'fought');
  if (problem !== undefined) return problem;
  const [dps, ...without] = replies.map((reply) =>
    reply.status === 'fought' ? dpsOf(reply.totals) : undefined,
  );
  return { status: 'gained', dps, without };
};
