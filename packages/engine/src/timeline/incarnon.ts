import type { TimelineEvent } from './events';
import type { Context, Fighting, IncarnonSetup, TimedHit } from './fighting';
import { armedNow } from './onSwitches';
import type { Handler } from './run';
import { loaded } from './weaponCycle';

type Handled = ReturnType<Handler<Fighting>>;

/** A gauge this close to full is full: expected value adds shares that may never sum exactly. */
const FULL = 1e-9;

const NORMAL = { charge: 0, isForm: false } as const;

/**
 * Whether a hit fills the gauge: a pellet on a weak point, or any direct hit, as the weapon says.
 * Extra hits and explosions don't (the wiki's Laetum page).
 */
const isDirect = ({ hit, built }: TimedHit) =>
  hit.trace.extraOf === undefined && built.attack.flags?.includes('isAoE') !== true;

const fills =
  ({ source }: IncarnonSetup['charge']) =>
  (hit: TimedHit) =>
    isDirect(hit) && (source === 'directHit' || hit.part.bodyParts.includes('weakPoint'));

/** What a shot's hits add to the gauge, in rounds: its share of each pellet in expected value. */
const chargedBy = (charge: IncarnonSetup['charge'], hits: readonly TimedHit[]) =>
  hits.filter(fills(charge)).reduce((sum, { amount }) => sum + amount * charge.perHit, 0);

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

/**
 * After a shot of an Incarnon gun (BIBLE §14): out of its form, its hits fill the gauge, and once it
 * is full the gun swaps to its form instead of firing again; in the form, it swaps back once its
 * rounds are spent, instead of reloading.
 */
export const afterShot = (
  context: Context,
  before: Fighting,
  { handled, from }: { readonly handled: Handled; readonly from: number },
): Handled => {
  const { incarnon } = context;
  if (incarnon === undefined) return handled;
  const now = before.incarnon ?? NORMAL;
  traced(context, from, now);
  const { max } = incarnon.charge;
  const added = now.isForm ? 0 : chargedBy(incarnon.charge, context.hits.slice(from));
  const charge = Math.min(now.charge + added, max);
  const isDue = now.isForm
    ? handled.next.some(({ kind }) => kind === 'reloadStart')
    : charge >= max - FULL;
  const state = { ...handled.state, incarnon: { ...now, charge } };
  return { ...handled, state, ...(isDue ? { next: swapInstead(handled.next) } : {}) };
};

/**
 * A swap to the form or back: it takes as long as the gun's reload, the form fires its gauge's
 * rounds, and the gun comes back with its magazine full (the wiki's Laetum page).
 */
export const onSwap = (context: Context, state: Fighting, at: number): Handled => {
  const toForm = state.incarnon?.isForm !== true;
  const swap = armedNow(context, { ...state, incarnon: NORMAL }, at).cycle.reload;
  const incarnon = { charge: 0, isForm: toForm };
  const { cycle } = armedNow(context, { ...state, incarnon }, at);
  const start = loaded(cycle, at + swap, context.fight.roller);
  context.swaps.push({ at, toForm });
  return { state: { ...state, incarnon, cycle: start.state }, next: start.next };
};
