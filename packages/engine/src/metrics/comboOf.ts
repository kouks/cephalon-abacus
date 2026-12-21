import type { Scenario } from '@abacus/data/schema/scenario';
import type { ComboInput, Stance, StanceHit } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Loadout } from '@/build/loadout';
import { swungTogether, type SwungHit } from '@/build/stanceHit';
import type { Warning } from '@/build/types';

import { firingModes } from './firingModes';

/** A stance's combo that a build swings: the stance in its slot and the combo of it it swings. */
export type Swung = { readonly id: string; readonly combo: ComboInput };
type Asked = Swung;
type Combo = Stance['combos'][number];

/** A timed combo: each swing's seconds at attack speed 1 (BIBLE §12). */
export type TimedCombo = Combo & { readonly times: readonly number[] };

/** What a combo's time comes from: the library's stances of the weapon's class. */
type Timing = Pick<Loadout, 'library' | 'weapon'>;

/** The game's times of every swing, where it has timed them all (T-16). */
const ownTimes = ({ swings }: Combo) => {
  const own = swings.map(({ seconds }) => seconds);
  return own.every((seconds) => seconds !== undefined) ? own : undefined;
};

const median = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = (sorted.length - 1) / 2;
  const [low, high] = [sorted[Math.floor(middle)], sorted[Math.ceil(middle)]];
  return low === undefined || high === undefined ? undefined : (low + high) / 2;
};

/** Each timed combo's seconds a swing at attack speed 1: its time ÷ its swings. */
const perSwing = (stances: readonly Stance[]) =>
  stances.flatMap(({ combos }) =>
    combos.flatMap((combo) => {
      const time = ownTimes(combo)?.reduce((sum, each) => sum + each, 0) ?? combo.duration;
      return time === undefined ? [] : [time / combo.swings.length];
    }),
  );

/** A swing's typical seconds at attack speed 1: the median of its class's combos, or every class's. */
const typicalSwing = ({ library, weapon }: Timing) => {
  const all = [...library.stances.values()];
  const own = all.filter((stance) => stance.class === weapon.melee?.stanceClass);
  return median(perSwing(own)) ?? median(perSwing(all));
};

/** A combo with no time of the wiki's or the game's, which `swingTimes` times approximately. */
export const isApproximate = (combo: Combo) =>
  combo.duration === undefined && ownTimes(combo) === undefined;

/**
 * Each swing's seconds at attack speed 1 (BIBLE §12, ABA-122): its own, where the game has timed
 * every swing (T-16); an even share of the wiki's time; or, where the wiki has none, its class's
 * typical swing. None only where the library has no timed combo at all.
 */
export const swingTimes = (combo: Combo, timing: Timing): readonly number[] | undefined => {
  const { swings, duration } = combo;
  const each = duration === undefined ? typicalSwing(timing) : duration / swings.length;
  return ownTimes(combo) ?? (each === undefined ? undefined : swings.map(() => each));
};

/** The weapon's own combo for an input, in place of its stance's (ABA-448): Verdilac's block. */
const ownCombo = ({ library, weapon }: Loadout, input: ComboInput) =>
  [...library.stances.values()]
    .find((stance) => stance.weapon === weapon.id)
    ?.combos.find((combo) => combo.input === input);

/** A combo whose every swing's first hit sets off what the normal attack does (Hate's, ABA-482). */
const settingOff = (combo: Combo, { melee }: Weapon): Combo => {
  if (melee?.swingsSetOff?.includes(combo.input) !== true) return combo;
  const setsOff = (hit: StanceHit, index: number): SwungHit =>
    index === 0 ? { ...hit, setsOff: true } : hit;
  return {
    ...combo,
    swings: combo.swings.map((each) => ({ ...each, hits: each.hits.map(setsOff) })),
  };
};

/** The combo with the hits of each swing marked where it has several (`swungTogether`). */
const together = (combo: Combo): Combo => ({
  ...combo,
  swings: combo.swings.map((each) => ({ ...each, hits: swungTogether(each.hits) })),
});

/** The combo the scenario asks for, the weapon's own where it has one, or why there is none. */
export const comboOf = (asked: Asked, loadout: Loadout) => {
  const { library, weapon } = loadout;
  const stanceId = asked.id;
  const stance = library.stances.get(stanceId);
  if (stance === undefined) return { warnings: [{ code: 'unknownStance', stanceId } as const] };
  if (stance.class !== weapon.melee?.stanceClass) {
    return {
      warnings: [{ code: 'otherClassStance', stanceId, stanceClass: stance.class } as const],
    };
  }
  const combo =
    ownCombo(loadout, asked.combo) ?? stance.combos.find(({ input }) => input === asked.combo);
  return combo === undefined
    ? { warnings: [{ code: 'noStanceCombo', stanceId, combo: asked.combo } as const] }
    : { combo: settingOff(together(combo), weapon), warnings: [] };
};

/**
 * The combo the scenario asks for, if the library has it for this weapon and it is timed: a fight and
 * a rotation swing it. Otherwise they swing the firing mode, as `evaluate`'s headline does.
 */
export const timedCombo = (asked: Asked | undefined, loadout: Loadout): TimedCombo | undefined => {
  const combo = asked === undefined ? undefined : comboOf(asked, loadout).combo;
  const times = combo === undefined ? undefined : swingTimes(combo, loadout);
  return combo === undefined || times === undefined ? undefined : { ...combo, times };
};

type Swinging = { readonly weapon: Weapon; readonly attackId: string };

/**
 * The stance's combo the build swings (BIBLE §12): one it names, with the normal attack, a melee
 * weapon's first firing mode. A stance with no combo is in its slot alone, and the firing mode swings
 * as with none; a combo with another attack swings that attack alone, and says so, as no attack of
 * the game swings a combo at another's damage (ABA-374).
 */
export const swungOf = (
  stance: Scenario['build']['stance'],
  { weapon, attackId }: Swinging,
): { readonly swung?: Swung; readonly warnings: readonly Warning[] } => {
  if (stance?.combo === undefined) return { warnings: [] };
  const swung = { id: stance.id, combo: stance.combo };
  if (attackId === firingModes(weapon)[0]?.id) return { swung, warnings: [] };
  return { warnings: [{ code: 'comboNeedsNormalAttack', stanceId: stance.id, attackId }] };
};
