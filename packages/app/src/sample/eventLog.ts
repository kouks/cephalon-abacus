import { capitalised } from '@/format/attackWords';
import { formatShort, formatSeconds, formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { dealtIn, inSteps } from './dealtIn';
import { buffRows } from './eventBuffs';
import { type Context, type LogKind, type LogRow, nameOf, row, shotRows } from './eventRows';
import { statusRows } from './eventStacks';
import { weaponLaneOf } from './lanes';
import { dealtBy, shotsOf } from './shots';

const EPSILON = 1e-9;

const stacksWords = (count: number) => `${formatStat(count)} ${count === 1 ? 'stack' : 'stacks'}`;

type Magazine = ReturnType<typeof weaponLaneOf>['magazines'][number];

const loadedWords = ({ label, shots }: Magazine) =>
  `${label.replace('Mag', 'Magazine')} loaded, ${String(shots.length)} shots`;

/** Each reload's start and end in the range, and the magazine it loaded. */
const weaponRows = ({ fight, words }: Context, range: Range) => {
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
const castRows = ({ fight, words }: Context, range: Range) => {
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

/** Each tick of a DoT in the range, a kind for each status. */
const tickRows = ({ fight, library }: Context, range: Range) =>
  dealtIn(fight, library, range).ticks.map((tick, index) =>
    row({
      id: `tick-${String(index)}`,
      kind: `ticks:${tick.status}`,
      t: tick.t,
      order: 4,
      label: `${nameOf(library, tick.status)} tick`,
      what:
        tick.stacks.length === 0
          ? 'On a break'
          : stacksWords(tick.stacks.reduce((sum, { share }) => sum + share, 0)),
      stacks: [],
      damage: formatShort(tick.damage * tick.share),
    }),
  );

/** Every event in the window, in order, and the direct damage it dealt. */
export const logOf = (context: Context, window?: Range) => {
  const { fight, library } = context;
  const range = window ?? { from: 0, until: fight.lasted };
  const all = shotsOf(fight.trace);
  const shots = all.filter(({ t }) => inSteps(t, range, fight));
  const rows = [
    ...shotRows(shots, context),
    ...statusRows(context, range, all),
    ...buffRows(context, range),
    ...weaponRows(context, range),
    ...castRows(context, range),
    ...tickRows(context, range),
  ].sort((one, other) => one.t - other.t || one.order - other.order);
  const direct = dealtIn(fight, library, range).hits.reduce((sum, hit) => sum + dealtBy(hit), 0);
  return { rows, direct: formatShort(direct) };
};

const FIXED = [
  { id: 'shots', label: 'Shots' },
  { id: 'statuses', label: 'Statuses' },
  { id: 'buffs', label: 'Buffs' },
  { id: 'weapon', label: 'Weapon' },
] as const;

const CASTS = { id: 'casts', label: 'Casts' } as const;

/** The kinds on to start with: each DoT's ticks are many, so they wait to be asked for. */
export const DEFAULT_LOG_KINDS: readonly LogKind[] = [...FIXED, CASTS].map(({ id }) => id);

/** Each kind of row, the casts and each DoT's ticks where the run has them, with how many the window has. */
export const logKindsOf = ({ fight, library, words }: Context, rows: readonly LogRow[]) =>
  [
    // "Shots", or a melee weapon's "Swings" (ABA-384).
    ...FIXED.map((kind) =>
      kind.id === 'shots' ? { ...kind, label: `${capitalised(words.shot)}s` } : kind,
    ),
    ...(fight.timeline.events.some(({ kind }) => kind === 'cast') ? [CASTS] : []),
    ...[...new Set(fight.ticks.map(({ status }) => status))].map((status) => ({
      id: `ticks:${status}` as const,
      label: `${nameOf(library, status)} ticks`,
    })),
  ].map((kind) => ({ ...kind, count: rows.filter((each) => each.kind === kind.id).length }));
