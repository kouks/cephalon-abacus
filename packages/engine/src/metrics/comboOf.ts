import type { Scenario } from '@abacus/data/schema/scenario';
import type { Stance } from '@abacus/data/schema/stance';

import type { Loadout } from '@/build/loadout';

type Asked = NonNullable<Scenario['build']['stance']>;
type Combo = Stance['combos'][number];

/** A timed combo: each swing's seconds at attack speed 1 (BIBLE §12). */
export type TimedCombo = Combo & { readonly times: readonly number[] };

/**
 * Each swing's seconds at attack speed 1: its own, where the game has timed every swing (T-16), or
 * an even share of the wiki's time. None where the wiki has no time.
 */
export const swingTimes = ({ swings, duration }: Combo): readonly number[] | undefined => {
  const own = swings.map(({ seconds }) => seconds);
  if (own.every((seconds) => seconds !== undefined)) return own;
  return duration === undefined ? undefined : swings.map(() => duration / swings.length);
};

/** The combo the scenario asks for, or why there is none. */
export const comboOf = (asked: Asked, { library, weapon }: Loadout) => {
  const stanceId = asked.id;
  const stance = library.stances.get(stanceId);
  if (stance === undefined) return { warnings: [{ code: 'unknownStance', stanceId } as const] };
  if (stance.class !== weapon.melee?.stanceClass) {
    return {
      warnings: [{ code: 'otherClassStance', stanceId, stanceClass: stance.class } as const],
    };
  }
  const combo = stance.combos.find(({ input }) => input === asked.combo);
  return combo === undefined
    ? { warnings: [{ code: 'noStanceCombo', stanceId, combo: asked.combo } as const] }
    : { combo, warnings: [] };
};

/**
 * The combo the scenario asks for, if the library has it for this weapon and it is timed: a fight and
 * a rotation swing it. Otherwise they swing the firing mode, as `evaluate`'s headline does.
 */
export const timedCombo = (asked: Asked | undefined, loadout: Loadout): TimedCombo | undefined => {
  const combo = asked === undefined ? undefined : comboOf(asked, loadout).combo;
  const times = combo === undefined ? undefined : swingTimes(combo);
  return combo === undefined || times === undefined ? undefined : { ...combo, times };
};
