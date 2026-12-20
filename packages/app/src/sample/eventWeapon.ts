import { counted } from '@/format/attackWords';
import { formatSeconds } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { type Context, row } from './eventRows';
import { weaponLaneOf } from './lanes';

const EPSILON = 1e-9;

type Magazine = ReturnType<typeof weaponLaneOf>['magazines'][number];

const loadedWords = ({ label, shots }: Magazine) =>
  `${label.replace('Mag', 'Magazine')} loaded, ${String(shots.length)} shots`;

/** Each reload's start and end in the range, and the magazine it loaded. */
export const weaponRows = ({ fight, words }: Context, range: Range) => {
  const { magazines } = weaponLaneOf(fight, '', words);
  const isIn = (t: number) => t >= range.from && t < range.until && t < fight.lasted - EPSILON;
  return fight.timeline.events.flatMap((event, index) => {
    if (event.kind !== 'reload') return [];
    const loaded = magazines.find(({ t }) => Math.abs(t - event.until) < 1e-6);
    const id = `reload-${String(index)}`;
    const base = { kind: 'weapon', stacks: [] } as const;
    return [
      ...(isIn(event.t)
        ? [
            row({
              ...base,
              id: `${id}-start`,
              t: event.t,
              order: 5,
              label: 'Reload starts',
              what: formatSeconds(event.until - event.t),
            }),
          ]
        : []),
      ...(isIn(event.until) && loaded
        ? [
            row({
              ...base,
              id: `${id}-end`,
              t: event.until,
              order: 0,
              label: 'Reload ends',
              what: loadedWords(loaded),
            }),
          ]
        : []),
    ];
  });
};

/** "In place of a reload, Magazine 2 loaded, 12 shots", or "At the cast rate". */
const castWords = (source: { readonly name: string } | undefined, loaded: Magazine | undefined) => {
  if (source === undefined) return 'At the cast rate';
  return loaded === undefined
    ? 'In place of a reload'
    : `In place of a reload, ${loadedWords(loaded)}`;
};

/**
 * Each ability cast in the range (ABA-390): a module's, in place of a reload, and the magazine it
 * loaded, or one at the cast rate.
 */
export const castRows = ({ fight, words }: Context, range: Range) => {
  const { magazines } = weaponLaneOf(fight, '', words);
  const loadedAt = (t: number) => magazines.find((each) => Math.abs(each.t - t) < 1e-6);
  return fight.timeline.events.flatMap((event, index) => {
    if (event.kind !== 'cast' || event.t < range.from || event.t >= range.until) return [];
    return [
      row({
        id: `cast-${String(index)}`,
        kind: 'casts',
        t: event.t,
        order: 0,
        label: `${event.source?.name ?? 'Ability'} cast`,
        what: castWords(event.source, loadedAt(event.t)),
        stacks: [],
      }),
    ];
  });
};

/**
 * Each refill of the magazine in the range (ABA-559), by the module that brought it. One that only
 * might have come, in expected value, has no row: it makes the next reload shorter.
 */
export const refillRows = ({ fight }: Context, range: Range) =>
  fight.timeline.events.flatMap((event, index) => {
    if (event.kind !== 'refill' || event.t < range.from || event.t >= range.until) return [];
    if (event.times < 1) return [];
    const rounds = event.rounds && counted(event.times * event.rounds, 'round');
    return [
      row({
        id: `refill-${String(index)}`,
        kind: 'weapon',
        t: event.t,
        order: 4,
        label: event.source.name,
        what: rounds === undefined ? 'Refills the magazine' : `Puts ${rounds} in the magazine`,
        stacks: [],
      }),
    ];
  });
