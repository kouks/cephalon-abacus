import type { TickTrace } from '@abacus/engine';

import { capitalised } from '@/format/attackWords';
import { formatShort, formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { dealtIn, inSteps } from './dealtIn';
import { buffRows } from './eventBuffs';
import { type Context, type LogKind, type LogRow, nameOf, row, shotRows } from './eventRows';
import { statusRows } from './eventStacks';
import { targetRows } from './eventTargets';
import { castRows, refillRows, weaponRows } from './eventWeapon';
import { dealtBy, shotsOf } from './shots';

const stacksWords = (count: number) => `${formatStat(count)} ${count === 1 ? 'stack' : 'stacks'}`;

/** What a tick is of: its stacks, which a Harmony's heavy attack takes every tick left of (ABA-660). */
const tickedWords = ({ stacks }: TickTrace) =>
  stacks.length === 0
    ? 'On a break'
    : `${stacksWords(stacks.reduce((sum, { share }) => sum + share, 0))}${stacks.some(({ ticks }) => ticks !== undefined) ? ', all their ticks at once' : ''}`;

/** Each tick of a DoT in the range, a kind for each status. */
const tickRows = ({ fight, library }: Context, range: Range) =>
  dealtIn(fight, library, range).ticks.map((tick, index) =>
    row({
      id: `tick-${String(index)}`,
      kind: `ticks:${tick.status}`,
      t: tick.t,
      order: 4,
      label: `${nameOf(library, tick.status)} tick`,
      what: tickedWords(tick),
      stacks: [],
      damage: formatShort(tick.damage * tick.share),
    }),
  );

/** Every event in the window, in order, and the direct damage it dealt, a group's overkill out. */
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
    ...refillRows(context, range),
    ...tickRows(context, range),
    ...targetRows(context, range),
  ].sort((one, other) => one.t - other.t || one.order - other.order);
  const { hits } = dealtIn(fight, library, range);
  const direct = hits.reduce((sum, hit) => sum + dealtBy(hit) * (hit.kept ?? 1), 0);
  return { rows, direct: formatShort(direct) };
};

const TARGETS = { id: 'targets', label: 'Targets and kills' } as const;

const FIXED = [
  { id: 'shots', label: 'Shots' },
  { id: 'statuses', label: 'Statuses' },
  { id: 'buffs', label: 'Buffs' },
  { id: 'weapon', label: 'Weapon' },
] as const;

const CASTS = { id: 'casts', label: 'Casts' } as const;

/** The kinds on to start with: each DoT's ticks are many, so they wait to be asked for. */
export const DEFAULT_LOG_KINDS: readonly LogKind[] = [TARGETS, ...FIXED, CASTS].map(({ id }) => id);

/** Each kind of row, a group's targets and kills, the casts and each DoT's ticks where the run has them, with how many the window has. */
export const logKindsOf = ({ fight, library, words }: Context, rows: readonly LogRow[]) =>
  [
    ...(fight.timeline.group === undefined ? [] : [TARGETS]),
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
