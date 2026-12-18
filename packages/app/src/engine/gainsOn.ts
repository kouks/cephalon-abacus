import { scenarioSchema } from '@abacus/data/schema/scenario';

import { type DpsFighter, dpsPool } from './dpsPool';
import { gainScenarios, gainsFrom } from './gains';
import type { GainsReply } from './protocol';
import type { Send } from './send';
import { failed, unexpected } from './send';

const dpsFrom =
  (send: Send): DpsFighter =>
  async (scenario) => {
    try {
      const response = await send({ kind: 'dps', scenario });
      if (response.kind !== 'dps') throw unexpected(response);
      return response.reply;
    } catch (error) {
      return failed(error);
    }
  };

/**
 * A build's gains (ABA-462): its fights, one `dps` request each, spread over the Workers `sends`
 * gives, started at the first ask. One that isn't a scenario is sent alone, so the Worker says what
 * is wrong with it. Undefined if a newer build's gains took over.
 */
export const gainsOn = (sends: () => readonly Send[]) => {
  const fight = dpsPool(() => sends().map(dpsFrom));
  return async (scenario: unknown): Promise<GainsReply | undefined> => {
    const parsed = scenarioSchema.safeParse(scenario);
    const replies = await fight(parsed.success ? gainScenarios(parsed.data) : [scenario]);
    return replies === undefined ? undefined : gainsFrom(replies);
  };
};
