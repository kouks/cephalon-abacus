import type { Combo } from '@/build/combo';
import { comboMultiplier } from '@/build/combo';
import type { Loadout } from '@/build/loadout';
import { reachesTarget } from '@/resolve/factors/rangeFactor';
import type { Roller } from '@/resolve/roller';

import type { PelletHit } from './pellet';
import type { Strike } from './strikes';

/** A melee weapon's counter in a fight: its count, and when its timer runs out. */
export type ComboState = { readonly count: number; readonly until: number };

/** Its rules, and a shot's strikes at each count. */
export type ComboSetup = {
  readonly rules: Combo;
  readonly strikesAt: (count: number) => readonly Strike[];
};

/** A melee weapon's strikes at each combo multiplier, each built once; none for any other weapon. */
export const comboSetupOf = (
  loadout: Loadout,
  strikesOf: (at: Loadout) => readonly Strike[],
): ComboSetup | undefined => {
  const { combo } = loadout;
  if (combo === undefined) return undefined;
  const built = new Map<number, readonly Strike[]>();
  const strikesAt = (count: number) => {
    const multiplier = comboMultiplier(count, combo.most);
    const strikes = built.get(multiplier) ?? strikesOf({ ...loadout, combo: { ...combo, count } });
    built.set(multiplier, strikes);
    return strikes;
  };
  return { rules: combo, strikesAt };
};

/** A fight starts at the build's count, with the whole of its timer. */
export const comboStart = ({ count, duration }: Combo): ComboState => ({ count, until: duration });

/** The count at a moment: once its timer has run out, the initial combo (the wiki's Melee Combo). */
export const countAt = ({ count, until }: ComboState, at: number, { initial }: Combo): number =>
  at > until ? initial : count;

/** What a shot strikes, at the count it fires at: a hit is at the combo before its own points. */
export const strikesNow = (
  setup: ComboSetup | undefined,
  state: ComboState | undefined,
  at: number,
): readonly Strike[] | undefined =>
  setup === undefined || state === undefined
    ? undefined
    : setup.strikesAt(countAt(state, at, setup.rules));

/** A hit of the weapon's own, not an extra hit, that gets to the enemy. */
const isLanded = ({ hit }: PelletHit) =>
  hit.trace.extraOf === undefined && reachesTarget(hit.trace.factors);

type Hits = { readonly at: number; readonly hits: readonly PelletHit[]; readonly roller: Roller };

/**
 * The counter after a shot (BIBLE §12): each hit that gets to the enemy adds a point, and one more
 * with the combo chance, and starts the timer again. Hits that miss add none.
 */
export const comboAfter = (
  setup: ComboSetup | undefined,
  state: ComboState | undefined,
  { at, hits, roller }: Hits,
): { readonly combo?: ComboState } => {
  if (setup === undefined || state === undefined) return {};
  const { rules } = setup;
  const points = hits
    .filter(isLanded)
    .reduce((sum, { amount }) => sum + amount * (1 + roller.count(rules.chance)), 0);
  if (points === 0) return { combo: state };
  return { combo: { count: countAt(state, at, rules) + points, until: at + rules.duration } };
};
