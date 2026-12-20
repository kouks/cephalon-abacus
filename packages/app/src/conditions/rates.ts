import type { Scenario } from '@abacus/data/schema/scenario';

import { withScenario } from '@/combat/combat';
import { numberOrNone } from '@/combat/combatFields';
import { defined } from '@/ui/props';

import type { Switched } from './conditionals';

/** A rate of the fight's: what it counts, its field, and the triggers it meets. */
type Rate = {
  readonly field: 'killRate' | 'castRate';
  readonly label: string;
  readonly why: string;
  readonly meets: ReadonlySet<string>;
};

/** Kills elsewhere: the triggers the engine's `kill` event meets (ABA-303). */
const KILLS: Rate = {
  field: 'killRate',
  label: 'Kills elsewhere',
  why: 'Other enemies killed a second in the fight. On-kill stacks start as set above, then run out, as in the game; these kills earn them again.',
  meets: new Set(['onKill', 'onWeakPointKill']),
};

/** A melee weapon's kills are melee kills too (ABA-608). */
const MELEE_KILLS: Rate = { ...KILLS, meets: new Set([...KILLS.meets, 'onMeleeKill']) };

/** Ability casts: what the engine's `cast` event meets (ABA-341). */
const CASTS: Rate = {
  field: 'castRate',
  label: 'Casts',
  why: 'Abilities cast a second in the fight. On-cast stacks start as set above, then run out, as in the game; these casts earn them again.',
  meets: new Set(['onAbilityCast']),
};

type RateOptions = {
  readonly switches: readonly Switched[];
  readonly scenario: Scenario;
  /** The weapon is melee, so the fight's kills are melee kills (ABA-608). */
  readonly isMelee?: boolean;
  readonly onChange: (scenario: Scenario) => void;
};

/** Its field, where a conditional earns stacks from it, or where a rate is set, so it can be cleared. */
const fieldOf = (rate: Rate, { switches, scenario, onChange }: RateOptions) => {
  const value = scenario[rate.field] ?? 0;
  if (value === 0 && !switches.some(({ trigger }) => rate.meets.has(trigger))) return undefined;
  return {
    label: rate.label,
    description: rate.why,
    unit: 'perSecond' as const,
    value,
    minValue: 0,
    step: 0.1,
    onChange: numberOrNone((next) => {
      onChange(withScenario(scenario, { [rate.field]: next === 0 ? undefined : next }));
    }),
  };
};

/**
 * Kills elsewhere, which earn on-kill stacks in a fight; none where nothing counts them, and off for
 * a battle group, whose fight the engine gives no others (ABA-593).
 */
export const killRateOf = (options: RateOptions) => {
  const field = fieldOf(options.isMelee === true ? MELEE_KILLS : KILLS, options);
  if (field === undefined || options.scenario.group === undefined) {
    return defined({ killRate: field });
  }
  return { killRate: { ...field, disabledReason: 'A group’s own kills count' } };
};

/** Whether the fight's kills, a group's own or elsewhere, earn on-melee-kill stacks (ABA-608). */
export const hasMeleeKills = ({ group, killRate = 0 }: Scenario, isMelee: boolean) =>
  isMelee && (group !== undefined || killRate > 0);

/** Ability casts, which earn on-cast stacks in a fight; none where nothing counts them. */
export const castRateOf = (options: RateOptions) => defined({ castRate: fieldOf(CASTS, options) });

/** The list's rates: kills elsewhere and casts, and whether the kills are melee kills. */
export const ratesOf = (options: RateOptions) => ({
  ...killRateOf(options),
  ...castRateOf(options),
  hasMeleeKills: hasMeleeKills(options.scenario, options.isMelee === true),
});
