import type { TimelineEvent } from './events';
import type { Armed, Context, Fighting, Setup, Switching } from './fighting';
import { isInForm } from './fighting';
import type { Handler } from './run';
import { resetBy } from './resets';
import { spentBy } from './spent';
import { NO_STATUSES } from './statuses';
import { earned, stacksNow, switchesStart } from './switches';
import { metAt } from './triggers';

/** The setup firing another mode: none of the one before's combo, sniper combo, swings or hooks. */
const firing = ({ switching, incarnon, fight, enemy }: Setup, armed: Armed): Setup => ({
  ...armed,
  fight,
  enemy,
  ...(switching === undefined ? {} : { switching }),
  ...(incarnon === undefined ? {} : { incarnon }),
});

/** The stacks the build's switches are at: those they start with where none earn any. */
const stacksOf = (switching: Switching | undefined, state: Fighting, at: number) =>
  switching === undefined
    ? new Map<string, number>()
    : stacksNow(switching.conditionals, state.switches ?? NO_STATUSES, at);

/**
 * The firing mode at the stacks the build's switches are at, at a time (BIBLE §13): an Incarnon
 * gun's form while it is in it (BIBLE §14).
 */
export const armedNow = (setup: Setup, state: Fighting, at: number): Setup => {
  const { switching, incarnon } = setup;
  const stacks = stacksOf(switching, state, at);
  if (isInForm(state, at) && incarnon !== undefined) {
    return firing(setup, incarnon.armedAt(stacks));
  }
  return switching === undefined ? setup : { ...setup, ...switching.armedAt(stacks) };
};

const NO_RESETS: ReadonlyMap<string, number> = new Map();

const killAt = (at: number): TimelineEvent => ({ kind: 'kill', at });

/** A fight's switches as it starts, and its first kill elsewhere. */
export const switchingStart = ({ switching }: Pick<Setup, 'switching'>) => {
  if (switching === undefined) return { state: {}, next: [] };
  const { conditionals, killEvery } = switching;
  return {
    state: { switches: switchesStart(conditionals) },
    next: killEvery === undefined ? [] : [killAt(killEvery)],
  };
};

const nextKill = (event: TimelineEvent, { killEvery }: Switching) =>
  event.kind === 'kill' && killEvery !== undefined ? [killAt(event.at + killEvery)] : [];

/**
 * Each event, then the stacks its shot spent, then those the triggers it met earn, then those that
 * reset (BIBLE §13): its hits', a break of shields, a reload, a kill elsewhere, which brings the next.
 */
export const switched = (context: Context, handle: Handler<Fighting>): Handler<Fighting> => {
  const { switching, fight } = context;
  if (switching === undefined) return handle;
  return (state, event) => {
    const from = context.hits.length;
    const handled = handle(state, event);
    const happened = {
      event,
      before: state.enemy,
      after: handled.state.enemy,
      hits: context.hits.slice(from),
    };
    const met = metAt(happened, { ...fight, weakPoint: switching.weakPoint });
    const before = spentBy(switching.conditionals, handled.state.switches ?? NO_STATUSES, happened);
    const earnt = earned(switching.conditionals, before, {
      met,
      at: event.at,
      roller: fight.roller,
    });
    const counting = { switches: earnt, resets: handled.state.resets ?? NO_RESETS };
    const { switches, resets } = resetBy(switching.conditionals, counting, met);
    return {
      ...handled,
      state: { ...handled.state, switches, ...(resets.size === 0 ? {} : { resets }) },
      next: [...handled.next, ...nextKill(event, switching)],
    };
  };
};
