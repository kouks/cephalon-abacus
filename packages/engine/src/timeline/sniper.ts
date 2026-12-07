import type { Attack } from '@abacus/data/schema/attack';

import type { Loadout } from '@/build/loadout';
import type { SniperCombo } from '@/build/sniperCombo';
import { hitMultiplier } from '@/build/sniperCombo';
import { reachesTarget } from '@/resolve/factors/rangeFactor';

import type { PelletHit } from './pellet';
import type { Strike } from './strikes';

/** A sniper rifle's counter in a fight: its count, and when it last changed by a hit or a step down. */
export type SniperState = { readonly count: number; readonly since: number };

/** Its rules, a shot's strikes at each count, and the attack fired, whose own hits build it. */
export type SniperSetup = {
  readonly rules: SniperCombo;
  readonly strikesAt: (count: number) => readonly Strike[];
  readonly fired?: Attack;
};

/** A sniper rifle's strikes at each multiplier, each built once; none for any other weapon. */
export const sniperSetupOf = (
  loadout: Loadout,
  strikesOf: (at: Loadout) => readonly Strike[],
): SniperSetup | undefined => {
  const { sniper } = loadout;
  if (sniper === undefined) return undefined;
  const built = new Map<number, readonly Strike[]>();
  const strikesAt = (count: number) => {
    const multiplier = hitMultiplier({ ...sniper, count });
    const strikes =
      built.get(multiplier) ?? strikesOf({ ...loadout, sniper: { ...sniper, count } });
    built.set(multiplier, strikes);
    return strikes;
  };
  const fired = strikesAt(sniper.count)[0]?.built.attack;
  return { rules: sniper, strikesAt, ...(fired === undefined ? {} : { fired }) };
};

export const sniperStart = ({ count }: SniperCombo): SniperState => ({ count, since: 0 });

/** The steps it has dropped by `at`: one each `reset` seconds without a hit (the wiki's Sniper Rifle page). */
const stepsBy = ({ since }: SniperState, at: number, { reset }: SniperCombo) =>
  Math.floor((at - since) / reset + 1e-9);

const countAt = (state: SniperState, at: number, rules: SniperCombo) =>
  Math.max(0, state.count - stepsBy(state, at, rules));

/**
 * What a shot strikes, at the count it fires at, and its own hit (T-81).
 * shortcut: a shot's later pellets don't count the earlier ones; fine for Vectis Prime's multishot 1, revisit for multishot snipers.
 */
export const sniperStrikes = (
  setup: SniperSetup | undefined,
  state: SniperState | undefined,
  at: number,
): readonly Strike[] | undefined =>
  setup === undefined || state === undefined
    ? undefined
    : setup.strikesAt(countAt(state, at, setup.rules));

/** How much of the attack fired's own hits landed, and missed: not extra hits, nor what it sets off. */
const tally = (hits: readonly PelletHit[], fired: Attack | undefined) =>
  hits
    .filter(({ hit, built }) => built.attack.id === fired?.id && hit.trace.extraOf === undefined)
    .reduce(
      (sum, { hit, amount }) =>
        reachesTarget(hit.trace.factors)
          ? { ...sum, landed: sum.landed + amount }
          : { ...sum, missed: sum.missed + amount },
      { landed: 0, missed: 0 },
    );

/**
 * The counter after a shot (BIBLE §4): each pellet that lands adds one and starts the timer again,
 * and each that misses takes one off. AoE and DoT add none (the wiki's Sniper Rifle page).
 */
export const sniperAfter = (
  setup: SniperSetup | undefined,
  state: SniperState | undefined,
  { at, hits }: { readonly at: number; readonly hits: readonly PelletHit[] },
): { readonly sniper?: SniperState } => {
  if (setup === undefined || state === undefined) return {};
  const { landed, missed } = tally(hits, setup.fired);
  const count = Math.max(0, countAt(state, at, setup.rules) + landed - missed);
  const since = landed > 0 ? at : state.since + stepsBy(state, at, setup.rules) * setup.rules.reset;
  return { sniper: { count, since } };
};
