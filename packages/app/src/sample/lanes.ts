import type { SimulationResult, Step } from '@abacus/engine';

import { type AttackWords, counted } from '@/format/attackWords';
import { formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { eventsOf } from './events';
import { shotsOf } from './shots';
import { magazinesOf, reloadsOf } from './windows';

const EPSILON = 1e-9;

const stretchesOf = (fight: SimulationResult, kind: 'reload' | 'swap' | 'incarnon') =>
  eventsOf(fight)
    .filter((event) => event.kind === kind && event.until !== undefined)
    .map(({ t, until = fight.lasted }) => ({ id: `${kind}-${String(t)}`, t, until }));

/** "Reload · 3.7 s", and what the cursor says through it: "reloading". */
const pausesOf = (fight: SimulationResult) => {
  const forms = stretchesOf(fight, 'incarnon');
  const isToForm = (until: number) => forms.some(({ t }) => Math.abs(t - until) < EPSILON);
  return [
    ...stretchesOf(fight, 'reload').map((reload) => ({
      ...reload,
      name: 'Reload',
      doing: 'reloading',
    })),
    ...stretchesOf(fight, 'swap').map((swap) => ({
      ...swap,
      name: 'Swap',
      doing: isToForm(swap.until) ? 'swapping to the Incarnon form' : 'swapping back',
    })),
  ]
    .toSorted((one, other) => one.t - other.t)
    .map(({ name, ...pause }) => ({
      ...pause,
      label: `${name} · ${formatStat(pause.until - pause.t)} s`,
    }));
};

/**
 * The weapon over the run: each magazine, the module cast to load it where one was (ABA-390), and a
 * tick for each shot in it, its reloads and Incarnon swaps, which it can't fire through (ABA-401),
 * and its Incarnon form; a shot in the weapon's words.
 */
export const weaponLaneOf = (fight: SimulationResult, label: string, { shot }: AttackWords) => {
  const shots = shotsOf(fight.trace).map(({ t }) => t);
  const casts = reloadsOf(fight).filter(({ castBy }) => castBy !== undefined);
  const castAt = (t: number) => casts.find((cast) => Math.abs(cast.t - t) < 1e-6)?.castBy;
  const kept = magazinesOf(fight);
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
  const where = kept.length > 0 ? ` in ${counted(magazines.length, 'magazine')}` : '';
  return {
    label,
    shot,
    words: `${counted(shots.length, shot)}${where}, a tick each`,
    magazines,
    reloads: pausesOf(fight),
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

/**
 * Each buff, those that earn stacks first, then those on all fight (ABA-427): a band while it is up,
 * its stacks on it, and a notch where it is refreshed.
 */
export const buffLanesOf = ({ timeline, lasted }: SimulationResult) =>
  [...timeline.switches, ...timeline.held].map(({ key, source, most, steps }) => {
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
