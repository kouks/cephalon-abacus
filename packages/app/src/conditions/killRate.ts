import type { Scenario } from '@abacus/data/schema/scenario';

import { withScenario } from '@/combat/combat';
import { numberOrNone } from '@/combat/combatFields';

import type { Switched } from './conditionals';

/** The triggers a kill elsewhere meets (the engine's `kill` event). */
const MET_BY_KILLS = new Set(['onKill', 'onWeakPointKill']);

/** Why it is there: a switch sets the stacks a fight starts with, and they run out (ABA-303). */
const WHY =
  'Other enemies killed a second in the fight. On-kill stacks start as set above, then run out, as in the game; these kills earn them again.';

type KillRateOptions = {
  readonly switches: readonly Switched[];
  readonly scenario: Scenario;
  readonly onChange: (scenario: Scenario) => void;
};

/**
 * Kills elsewhere, where a conditional earns stacks from them, or where a rate is set, so it can be
 * cleared; none where neither.
 */
export const killRateOf = ({ switches, scenario, onChange }: KillRateOptions) =>
  switches.some(({ trigger }) => MET_BY_KILLS.has(trigger)) || (scenario.killRate ?? 0) > 0
    ? {
        killRate: {
          label: 'Kills elsewhere',
          description: WHY,
          unit: 'perSecond' as const,
          value: scenario.killRate ?? 0,
          minValue: 0,
          step: 0.1,
          onChange: numberOrNone((killRate) => {
            onChange(withScenario(scenario, { killRate: killRate === 0 ? undefined : killRate }));
          }),
        },
      }
    : {};
