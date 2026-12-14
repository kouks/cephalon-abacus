import { aggregate } from '@/build/aggregate';
import { totalIn } from '@/build/stats/moddedStat';

import type { TimelineEvent } from './events';
import type { PelletHit } from './pellet';
import type { Context, Fighting, IncarnonSetup, TimedHit } from './fighting';
import { armedNow } from './onSwitches';
import type { Handler } from './run';
import { loaded } from './weaponCycle';

type Handled = ReturnType<Handler<Fighting>>;

/** A gauge this close to full is full: expected value adds shares that may never sum exactly. */
const FULL = 1e-9;

const NORMAL: NonNullable<Fighting['incarnon']> = { charge: 0, isForm: false };
const FORM: NonNullable<Fighting['incarnon']> = { charge: 0, isForm: true };

/**
 * Whether a hit fills the gauge: a pellet on a weak point, or any direct hit, as the weapon says.
 * Extra hits and explosions don't (the wiki's Laetum page).
 */
const isDirect = ({ hit, built }: TimedHit) =>
  hit.trace.extraOf === undefined && built.attack.flags?.includes('isAoE') !== true;

type Gauge = Extract<IncarnonSetup['charge'], { readonly perHit: number }>;

const fills =
  ({ source }: Gauge) =>
  (hit: TimedHit) =>
    isDirect(hit) && (source === 'directHit' || hit.part.bodyParts.includes('weakPoint'));

/**
 * What a shot's hits add to the gauge, in rounds: its share of each pellet in expected value, each
 * with what its bonuses on a head add (Incarnon Efficiency's +50%, the wiki's Laetum page).
 */
const chargedBy = (charge: Gauge, hits: readonly TimedHit[]) =>
  hits
    .filter(fills(charge))
    .reduce(
      (sum, { amount, built }) =>
        sum + amount * charge.perHit * aggregate(totalIn(built.totals, 'incarnon.charge'), 1),
      0,
    );

const isCycle = ({ kind }: TimelineEvent) => kind === 'fire' || kind === 'reloadStart';

/** The cycle's next event, a shot or a reload, becomes a swap at its time. */
const swapInstead = (next: readonly TimelineEvent[]): readonly TimelineEvent[] => {
  const at = Math.min(...next.filter(isCycle).map((event) => event.at));
  return Number.isFinite(at)
    ? [...next.filter((event) => !isCycle(event)), { kind: 'incarnonSwap', at }]
    : next;
};

/** Each hit of the shot with the gauge it fired at and whether in the form. */
const traced = (context: Context, from: number, incarnon: NonNullable<Fighting['incarnon']>) => {
  for (const [index, hit] of context.hits.entries()) {
    if (index < from) continue;
    context.hits[index] = { ...hit, hit: { ...hit.hit, trace: { ...hit.hit.trace, incarnon } } };
  }
};

type Shot = { readonly handled: Handled; readonly from: number; readonly at: number };
type Swing = Extract<IncarnonSetup['charge'], { readonly source: 'heavyAtCombo' }>;

/**
 * After a shot of an Incarnon gun (BIBLE §14): out of its form, its hits fill the gauge, and once it
 * is full the gun swaps to its form instead of firing again; in the form, it swaps back once its
 * rounds are spent, instead of reloading.
 */
const afterGunShot = (
  context: Context,
  before: Fighting,
  { handled, from, charge }: Shot & { readonly charge: Gauge },
) => {
  const now = before.incarnon ?? NORMAL;
  traced(context, from, now);
  const added = now.isForm ? 0 : chargedBy(charge, context.hits.slice(from));
  const filled = Math.min(now.charge + added, charge.max);
  const isDue = now.isForm
    ? handled.next.some(({ kind }) => kind === 'reloadStart')
    : filled >= charge.max - FULL;
  const state = { ...handled.state, incarnon: { ...now, charge: filled } };
  return { ...handled, state, ...(isDue ? { next: swapInstead(handled.next) } : {}) };
};

/** A melee form that ran out before the shot, back to normal, with its swap back. */
const expired = (context: Context, before: Fighting, at: number) => {
  const now = before.incarnon ?? NORMAL;
  if (now.until === undefined || at < now.until) return now;
  context.swaps.push({ at: now.until, until: now.until, toForm: false });
  return NORMAL;
};

/** Whether a hit is a heavy attack at the combo multiplier that turns the form on, or more. */
export const turnsOn =
  (combo: number) =>
  ({ hit, built, amount }: PelletHit) =>
    amount > 0 && built.attack.flags?.includes('heavy') === true && (hit.trace.combo ?? 1) >= combo;

/**
 * After a swing of an Incarnon melee weapon (BIBLE §14): a heavy attack at its combo multiplier or
 * more turns the form on, for its duration, and one in the form doesn't renew it.
 */
const afterSwing = (
  context: Context,
  before: Fighting,
  { handled, from, at, charge: { combo, duration } }: Shot & { readonly charge: Swing },
) => {
  const now = expired(context, before, at);
  traced(context, from, now);
  const isOn = !now.isForm && context.hits.slice(from).some(turnsOn(combo));
  if (isOn) context.swaps.push({ at, until: at, toForm: true });
  const incarnon = isOn ? { charge: 0, isForm: true, until: at + duration } : now;
  return { ...handled, state: { ...handled.state, incarnon } };
};

/** After a shot of an Incarnon weapon whose form the fight fires (BIBLE §14). */
export const afterShot = (context: Context, before: Fighting, shot: Shot): Handled => {
  const charge = context.incarnon?.charge;
  if (charge === undefined) return shot.handled;
  return charge.source === 'heavyAtCombo'
    ? afterSwing(context, before, { ...shot, charge })
    : afterGunShot(context, before, { ...shot, charge });
};

/**
 * A swap to the form or back: it takes as long as the gun's reload, the form fires its gauge's
 * rounds, and the gun comes back with its magazine full (the wiki's Laetum page).
 */
export const onSwap = (context: Context, state: Fighting, at: number): Handled => {
  const toForm = state.incarnon?.isForm !== true;
  // The form's reload is the gun's, which holstering doesn't replace (BIBLE §9).
  const swap = armedNow(context, { ...state, incarnon: FORM }, at).cycle.reload;
  const incarnon = { charge: 0, isForm: toForm };
  const { cycle } = armedNow(context, { ...state, incarnon }, at);
  const start = loaded(cycle, at + swap, context.fight.roller);
  context.swaps.push({ at, until: at + swap, toForm });
  return { state: { ...state, incarnon, cycle: start.state }, next: start.next };
};
