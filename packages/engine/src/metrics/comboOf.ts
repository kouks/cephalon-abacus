import type { Scenario } from '@abacus/data/schema/scenario';
import type { Stance } from '@abacus/data/schema/stance';

import type { Loadout } from '@/build/loadout';

type Asked = NonNullable<Scenario['build']['stance']>;
type Combo = Stance['combos'][number];

/** A combo the wiki times: its seconds at attack speed 1. */
export type TimedCombo = Combo & { readonly duration: number };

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
 * The combo the scenario asks for, if the library has it for this weapon and the wiki times it: a
 * fight and a rotation swing it. Otherwise they swing the firing mode, as `evaluate`'s headline does.
 */
export const timedCombo = (asked: Asked | undefined, loadout: Loadout): TimedCombo | undefined => {
  const combo = asked === undefined ? undefined : comboOf(asked, loadout).combo;
  return combo?.duration === undefined ? undefined : { ...combo, duration: combo.duration };
};
