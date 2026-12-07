import type { TimelineEvent } from './events';
import type { Context, Fighting, Setup, Switching } from './fighting';
import type { Handler } from './run';
import { NO_STATUSES } from './statuses';
import { earned, stacksNow, switchesStart } from './switches';
import { metAt } from './triggers';

/** The firing mode at the stacks the build's switches are at, at a time (BIBLE §13). */
export const armedNow = <Given extends Setup>(setup: Given, state: Fighting, at: number): Given => {
  const { switching } = setup;
  if (switching === undefined) return setup;
  const stacks = stacksNow(switching.conditionals, state.switches ?? NO_STATUSES, at);
  return { ...setup, ...switching.armedAt(stacks) };
};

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
 * Each event, and then the stacks the triggers it met earn (BIBLE §13): its hits', a break of
 * shields, a reload, a kill elsewhere, which brings the next.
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
    const before = handled.state.switches ?? NO_STATUSES;
    const switches = earned(switching.conditionals, before, {
      met,
      at: event.at,
      roller: fight.roller,
    });
    return {
      ...handled,
      state: { ...handled.state, switches },
      next: [...handled.next, ...nextKill(event, switching)],
    };
  };
};
