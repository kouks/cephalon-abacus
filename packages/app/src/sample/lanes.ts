import type { SimulationResult, Step } from '@abacus/engine';

import { formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { eventsOf } from './events';
import { shotsOf } from './shots';
import { reloadsOf, windowsOf } from './windows';

const EPSILON = 1e-9;

const counted = (count: number, one: string) =>
  `${formatStat(count)} ${count === 1 ? one : `${one}s`}`;

const stretchesOf = (fight: SimulationResult, kind: 'reload' | 'incarnon') =>
  eventsOf(fight)
    .filter((event) => event.kind === kind && event.until !== undefined)
    .map(({ t, until = fight.lasted }) => ({ id: `${kind}-${String(t)}`, t, until }));

/**
 * The weapon over the run: each magazine, the module cast to load it where one was (ABA-390), and a
 * tick for each shot in it, its reloads, and its Incarnon form.
 */
export const weaponLaneOf = (fight: SimulationResult, label: string) => {
  const shots = shotsOf(fight.trace).map(({ t }) => t);
  const casts = reloadsOf(fight).filter(({ castBy }) => castBy !== undefined);
  const castAt = (t: number) => casts.find((cast) => Math.abs(cast.t - t) < 1e-6)?.castBy;
  const kept = windowsOf(fight).filter(({ id }) => id.startsWith('magazine-'));
  const ranges =
    kept.length > 0 ? kept.map(({ range }) => range) : [{ from: 0, until: fight.lasted }];
  const magazines = ranges.flatMap((range, index) =>
    range === undefined
      ? []
      : [
          {
            id: `magazine-${String(index + 1)}`,
            label: `Mag ${String(index + 1)}`,
            t: range.from,
            until: range.until,
            shots: shots.filter((t) => t >= range.from - EPSILON && t <= range.until + EPSILON),
            castBy: castAt(range.from),
          },
        ],
  );
  const reloads = stretchesOf(fight, 'reload').map((reload) => ({
    ...reload,
    label: `Reload · ${formatStat(reload.until - reload.t)} s`,
  }));
  const where = kept.length > 0 ? ` in ${counted(magazines.length, 'magazine')}` : '';
  return {
    label,
    words: `${counted(shots.length, 'shot')}${where}, a tick each`,
    magazines,
    reloads,
    forms: stretchesOf(fight, 'incarnon'),
  };
};

/** "On" for a switch that is on or off, else its stacks: "2". */
const stacksText = (value: number, most: number) => (most === 1 ? 'On' : formatStat(value));

const spansOf = (steps: readonly Step[], lasted: number, most: number) =>
  steps.map(({ t, value }, index) => ({
    t,
    until: steps[index + 1]?.t ?? lasted,
    share: most > 0 ? Math.min(value / most, 1) : 0,
    text: stacksText(value, most),
  }));

/** Each buff that earns stacks: a band while it is up, its stacks on it, and a notch where it is refreshed. */
export const buffLanesOf = ({ timeline, lasted }: SimulationResult) =>
  timeline.switches.map(({ key, source, most, steps }) => {
    const spans = spansOf(steps, lasted, most);
    const isUpBefore = (t: number) =>
      spans.some((span) => span.share > 0 && span.t < t - EPSILON && span.until >= t - EPSILON);
    return {
      key,
      label: source.name,
      most,
      steps,
      spans,
      notches: timeline.earned
        .filter((each) => each.key === key && isUpBefore(each.t))
        .map(({ t }) => t),
    };
  });

/** How long a step series was above none in a range, and its stacks over that time. */
export const upIn = (steps: readonly Step[], { from, until }: Range, lasted: number) =>
  steps.reduce(
    (sum, { t, value }, index) => {
      const time = Math.max(0, Math.min(steps[index + 1]?.t ?? lasted, until) - Math.max(t, from));
      return value > 0 ? { time: sum.time + time, stacks: sum.stacks + value * time } : sum;
    },
    { time: 0, stacks: 0 },
  );
