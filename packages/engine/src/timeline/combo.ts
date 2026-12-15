import type { Attack } from '@abacus/data/schema/attack';

import type { Combo } from '@/build/combo';
import { comboMultiplier, isHeavy, isTennokai, keptCount } from '@/build/combo';
import type { Loadout } from '@/build/loadout';
import { reachesTarget } from '@/resolve/factors/rangeFactor';
import type { Roller } from '@/resolve/roller';

import type { PelletHit } from './pellet';
import type { Strike } from './strikes';

/** The points a second the initial combo grows back at, once a heavy attack spends it (the wiki's Melee Combo). */
export const REGROWTH = 40;

/** A melee weapon's counter in a fight: its count, when it was set, and when its timer runs out. */
export type ComboState = {
  readonly count: number;
  readonly since: number;
  readonly until: number;
};

/** What a heavy attack does to the counter: how long its wind-up holds the timer, and how it keeps a share. */
type Spends = { readonly windUp: number; readonly keepsWhole: boolean };

/** Its rules, a shot's strikes at each count, the attack fired, and whether the shot spends the counter. */
export type ComboSetup = {
  readonly rules: Combo;
  readonly strikesAt: (count: number) => readonly Strike[];
  /** The attack fired: its own hits add points, unless it is heavy; what it sets off adds none. */
  readonly fired?: Attack;
  /** A shot with a heavy attack in it: a heavy attack, or a glaive's throw and its recall explosion. */
  readonly spends?: Spends;
};

const spendsOf = (strikes: readonly Strike[], loadout: Loadout): Spends | undefined =>
  strikes.some(({ built }) => isHeavy(built.attack) && !isTennokai(built.attack))
    ? {
        windUp: strikes[0]?.built.stats.chargeTime?.value ?? 0,
        keepsWhole: loadout.assumptions.heavyKeepsWholeCount,
      }
    : undefined;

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
  const strikes = strikesAt(combo.count);
  const fired = strikes[0]?.built.attack;
  const spends = spendsOf(strikes, loadout);
  return {
    rules: combo,
    strikesAt,
    ...(fired === undefined ? {} : { fired }),
    ...(spends === undefined ? {} : { spends }),
  };
};

/** A fight starts at the build's count, with the whole of its timer. */
export const comboStart = ({ count, duration }: Combo): ComboState => ({
  count,
  since: 0,
  until: duration,
});

type When = {
  readonly at: number;
  /** How long before `at` the timer stood still: a heavy attack's wind-up. */
  readonly paused?: number | undefined;
};

/**
 * The count at a moment (the wiki's Melee Combo): once its timer has run out, no more than the
 * initial combo, and below the initial combo, what has grown back at 40 a second since it was set.
 */
export const countAt = (state: ComboState, { at, paused = 0 }: When, { initial }: Combo) => {
  const { count, since, until } = state;
  const left = at - paused > until ? Math.min(count, initial) : count;
  return left < initial ? Math.min(initial, left + REGROWTH * (at - since)) : left;
};

/** What a shot strikes, at the count it fires at: a hit is at the combo before its own points. */
export const strikesNow = (
  setup: ComboSetup | undefined,
  state: ComboState | undefined,
  at: number,
): readonly Strike[] | undefined =>
  setup === undefined || state === undefined
    ? undefined
    : setup.strikesAt(countAt(state, { at, paused: setup.spends?.windUp }, setup.rules));

/** A hit of the attack fired, not an extra hit or an explosion it sets off, that gets to the enemy. */
export const isLanded = ({ hit, built }: PelletHit, fired: Attack | undefined) =>
  built.attack.id === fired?.id &&
  hit.trace.extraOf === undefined &&
  reachesTarget(hit.trace.factors);

type Hits = { readonly at: number; readonly hits: readonly PelletHit[]; readonly roller: Roller };

/**
 * Each hit of the attack fired that gets to the enemy adds its attack's points (a stance hit's own),
 * and one more with the combo chance, and starts the timer again. Hits that miss add none, nor do a
 * heavy attack's, nor the explosions a glaive's throw sets off (the wiki's Volatile Rebound).
 */
const gained = (state: ComboState, { rules, fired }: ComboSetup, { at, hits, roller }: Hits) => {
  if (fired !== undefined && isHeavy(fired)) return state;
  const pointsOf = ({ amount, built }: PelletHit) =>
    amount * ((built.attack.comboPoints ?? 1) + roller.count(rules.chance));
  const points = hits
    .filter((hit) => isLanded(hit, fired))
    .reduce((sum, hit) => sum + pointsOf(hit), 0);
  if (points === 0) return state;
  return { count: countAt(state, { at }, rules) + points, since: at, until: at + rules.duration };
};

/**
 * A heavy attack keeps Heavy Attack Efficiency's share of the count, whole and rounded up if
 * `heavyKeepsWholeCount` (T-15), and adds none. Its wind-up held the timer.
 */
const spent = (
  state: ComboState,
  { rules, spends }: ComboSetup & { spends: Spends },
  at: number,
) => {
  const share = countAt(state, { at, paused: spends.windUp }, rules) * rules.efficiency;
  const count = keptCount(share, spends.keepsWhole);
  return { count, since: at, until: state.until + spends.windUp };
};

/** The counter after a shot (BIBLE §12): its hits add to it, then a heavy attack in it spends it. */
export const comboAfter = (
  setup: ComboSetup | undefined,
  state: ComboState | undefined,
  hits: Hits,
): { readonly combo?: ComboState } => {
  if (setup === undefined || state === undefined) return {};
  const after = gained(state, setup, hits);
  const { spends } = setup;
  return { combo: spends === undefined ? after : spent(after, { ...setup, spends }, hits.at) };
};
