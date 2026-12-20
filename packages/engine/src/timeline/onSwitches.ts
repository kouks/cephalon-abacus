import type { TimelineEvent } from './events';
import type { Armed, Context, Fighting, Setup, Switching } from './fighting';
import { isInForm } from './fighting';
import { enemyOf, foeNow, foeOf } from './foes';
import { fuseHits } from './fuseHits';
import { isFirstInMagazine, isLastInMagazine, withShotIn } from './firstShot';
import type { Handler } from './run';
import { refilledAfter } from './refills';
import { resetBy } from './resets';
import { shieldsCut } from './shieldsCut';
import { spentBy } from './spent';
import { NO_STATUSES } from './statuses';
import { earned, type Met, stacksNow, switchesStart } from './switches';
import { metAt } from './triggers';
import { roundsLeft } from './weaponCycle';

/** The setup firing another mode: none of the one before's combo, sniper combo, swings or hooks. */
const firing = ({ switching, incarnon, foes, roller }: Setup, armed: Armed): Setup => ({
  ...armed,
  foes,
  roller,
  ...(switching === undefined ? {} : { switching }),
  ...(incarnon === undefined ? {} : { incarnon }),
});

/**
 * The stacks the build's switches are at: those they start with where none earn any, and a
 * magazine's first and last shots as the shot is (ABA-504, ABA-513).
 * shortcut: the shots count the magazine as the fight began, not as switches change it.
 */
const stacksOf = ({ switching, cycle }: Setup, state: Fighting, at: number) => {
  if (switching === undefined) return new Map<string, number>();
  const { conditionals } = switching;
  const stacks = stacksNow(conditionals, state.switches ?? NO_STATUSES, at);
  const first = isFirstInMagazine(cycle, state.cycle);
  return withShotIn(stacks, conditionals, { first, last: isLastInMagazine(cycle, state.cycle) });
};

/**
 * The firing mode at the stacks the build's switches are at, at a time (BIBLE §13): an Incarnon
 * gun's form while it is in it (BIBLE §14).
 */
export const armedNow = (setup: Setup, state: Fighting, at: number): Setup => {
  const { switching, incarnon } = setup;
  const stacks = stacksOf(setup, state, at);
  if (isInForm(state, at) && incarnon !== undefined) {
    return firing(setup, incarnon.armedAt(stacks));
  }
  return switching === undefined ? setup : { ...setup, ...switching.armedAt(stacks) };
};

/**
 * The rounds the gun's own magazine has left at a time (ABA-549): none in an Incarnon form, whose
 * rounds are its gauge (ABA-478).
 */
export const roundsNow = (setup: Setup, state: Fighting, at: number) =>
  isInForm(state, at) ? undefined : roundsLeft(armedNow(setup, state, at).cycle, state.cycle);

type Meeting = { readonly met: Met; readonly at: number };

/** The magazine after the refills the moment's triggers brought, each kept (ABA-559). */
const refilling = (context: Context, state: Fighting, { met, at }: Meeting) => {
  const { switching, roller, refilled } = context;
  const { refills = [] } = switching ?? {};
  const cycleNow = () => (isInForm(state, at) ? undefined : armedNow(context, state, at).cycle);
  const after = refilledAfter(state.cycle, { refills, met, at, roller, cycle: cycleNow });
  refilled.push(...after.refilled);
  return after.cycle;
};

const NO_RESETS: ReadonlyMap<string, number> = new Map();

const killAt = (at: number): TimelineEvent => ({ kind: 'kill', at });

const castAt = (at: number): TimelineEvent => ({ kind: 'cast', at });

/** A fight's switches as it starts, and its first kill elsewhere and cast, at their rates. */
export const switchingStart = ({ switching }: Pick<Setup, 'switching'>) => {
  if (switching === undefined) return { state: {}, next: [] };
  const { conditionals, killEvery, castEvery } = switching;
  return {
    state: { switches: switchesStart(conditionals) },
    next: [
      ...(killEvery === undefined ? [] : [killAt(killEvery)]),
      ...(castEvery === undefined ? [] : [castAt(castEvery)]),
    ],
  };
};

/** The next kill elsewhere, or cast, at its rate: a module's cast, in place of a reload, brings none. */
const nextOf = (event: TimelineEvent, { killEvery, castEvery }: Switching) => {
  if (event.kind === 'kill' && killEvery !== undefined) return [killAt(event.at + killEvery)];
  const isRated = event.kind === 'cast' && event.source === undefined;
  return isRated && castEvery !== undefined ? [castAt(event.at + castEvery)] : [];
};

type Killed = { readonly before: Fighting; readonly now: Fighting; readonly at: number };

/** The fight after a kill's stacks, with the shields they take off the enemies still alive (ABA-642). */
const afterKill = (context: Context, { before, now, at }: Killed) =>
  shieldsCut(context, now, {
    before: armedNow(context, before, at),
    after: armedNow(context, now, at),
  });

/**
 * Each event, then the stacks its shot spent, then those the triggers it met earn, then those that
 * reset, and the magazine they refill (BIBLE §13): its hits', a break of shields, a reload, a kill elsewhere or a cast, which brings
 * the next at its rate.
 */
export const switched = (context: Context, handle: Handler<Fighting>): Handler<Fighting> => {
  const { switching, roller } = context;
  if (switching === undefined) return handle;
  return (state, event) => {
    const from = context.hits.length;
    const handled = handle(state, event);
    const enemy = enemyOf(event, state);
    const happened = {
      event,
      before: foeNow(state, enemy).enemy,
      after: foeNow(handled.state, enemy).enemy,
      hits: context.hits
        .slice(from)
        .map((hit, each) => ({ ...hit, enemy: context.hitsOn[from + each] ?? enemy }))
        .filter(({ quiet }) => quiet !== true),
      fuses: fuseHits(event, state, handled.state),
    };
    const castsToReload = context.castReload !== undefined;
    const { fight } = foeOf(context, enemy);
    const { weakPoint, isMelee } = switching;
    const met = metAt(happened, { ...fight, weakPoint, isMelee, castsToReload });
    const before = spentBy(switching.conditionals, handled.state.switches ?? NO_STATUSES, happened);
    const earnt = earned(switching.conditionals, before, {
      met,
      at: event.at,
      roller,
    });
    const counting = { switches: earnt, resets: handled.state.resets ?? NO_RESETS };
    const { switches, resets } = resetBy(switching.conditionals, counting, met);
    const cycle = refilling(context, handled.state, { met, at: event.at });
    const now = { ...handled.state, cycle, switches, ...(resets.size === 0 ? {} : { resets }) };
    return {
      ...handled,
      state: event.kind === 'kill' ? afterKill(context, { before: state, now, at: event.at }) : now,
      next: [...handled.next, ...nextOf(event, switching)],
    };
  };
};
