import type { Library } from '@abacus/data/load/library';
import type { SimulationResult, Step } from '@abacus/engine';

import { type AttackWords, capitalised, counted } from '@/format/attackWords';
import { formatShort, formatSeconds, formatStat } from '@/format/numbers';
import { tierOf } from '@/graphs/tiers';

import { firedAt, type Foe, foesOf } from './foes';
import { stacksAt } from './reading';
import { pelletsOf } from './shot';
import { byPellet, dealtBy, pelletsIn, type Shot } from './shots';

const EPSILON = 1e-9;

/** A kind of row the Events view shows or hides: a DoT's ticks a kind each. */
export type LogKind =
  'targets' | 'shots' | 'statuses' | 'buffs' | 'weapon' | 'casts' | `ticks:${string}`;

/** A row of the run's events: when, what, what it did, the stacks it changed, and its damage. */
export type LogRow = {
  readonly id: string;
  readonly kind: LogKind;
  readonly t: number;
  /** Where it goes among the rows of its moment: a reload ends before the shot it lets fire. */
  readonly order: number;
  readonly time: string;
  readonly label: string;
  /** The enemy of a battle group it happened to, or a shot was fired at (ABA-599). */
  readonly foe?: Foe;
  readonly what: string;
  /** A square a pellet, in its crit tier's colour, where the run drew them. */
  readonly tiers?: readonly string[];
  /** "Bleed 1 → 2", "Inflicts Bleed"; none is a dash. */
  readonly stacks: readonly string[];
  readonly damage: string;
  readonly children?: readonly LogRow[];
};

/** The run, the library, and the weapon's words for its shots and pellets: a melee weapon's swings and hits. */
export type Context = {
  readonly fight: SimulationResult;
  readonly library: Library;
  readonly words: AttackWords;
};

export const nameOf = (library: Library, status: string) =>
  library.statuses.get(status)?.name ?? status;

export const row = (
  fields: Omit<LogRow, 'time' | 'damage'> & { readonly damage?: string },
): LogRow => ({
  ...fields,
  time: formatSeconds(fields.t),
  damage: fields.damage ?? '–',
});

/** Its stacks just before a moment, and once the moment is over. */
export const changeAt = (steps: readonly Step[], t: number) => ({
  before: stacksAt(steps, t - EPSILON * 2),
  after: stacksAt(steps, t),
});

type Statuses = SimulationResult['timeline']['statuses'];

/** "Bleed 1 → 2", for each of an enemy's statuses a moment changed. */
export const changesAt = (statuses: Statuses, t: number, library: Library) =>
  statuses.flatMap(({ status, steps }) => {
    const { before, after } = changeAt(steps, t);
    return Math.abs(after - before) < 1e-6
      ? []
      : [`${nameOf(library, status)} ${formatStat(before)} → ${formatStat(after)}`];
  });

/** "8 white · 1 yellow", or in expected value its pellets: "9 pellets". */
const tiersWords = (
  pellets: readonly (readonly Shot['hits'][number][])[],
  { hits }: Shot,
  { pellet }: AttackWords,
) => {
  if (hits.some(({ critTier }) => critTier === undefined)) return counted(pelletsIn(hits), pellet);
  const counts = new Map<number, number>();
  for (const [first] of pellets) {
    const tier = first?.critTier ?? 0;
    counts.set(tier, (counts.get(tier) ?? 0) + 1);
  }
  return [...counts]
    .sort(([one], [other]) => one - other)
    .map(([tier, count]) => `${String(count)} ${tierOf(tier).label.toLowerCase()}`)
    .join(' · ');
};

/** Each pellet of a shot: its crit tier where it has one, its damage by type, what it inflicted. */
const pelletRows = (shot: Shot, { library, words }: Context, parent: string): readonly LogRow[] => {
  const { numbers, hits, tiers, types, inflicts } = pelletsOf(shot, library);
  return numbers.map((number, index) => ({
    id: `${parent}-pellet-${number}`,
    kind: 'shots',
    t: shot.t,
    order: 1,
    time: '',
    label: `${capitalised(words.pellet)} ${number}`,
    what: [
      ...(tiers?.[index] ? [tiers[index].label] : []),
      ...types.flatMap(({ label, values }) =>
        values[index] === undefined || values[index] === '0' ? [] : [`${label} ${values[index]}`],
      ),
    ].join(' · '),
    ...(tiers?.[index] && { tiers: [tiers[index].color] }),
    stacks: (inflicts[index] ?? []).map((status) => `Inflicts ${status}`),
    damage: hits[index]?.value ?? '–',
  }));
};

/** Whom a shot at a moment is fired at, where it is one of a group, and the statuses on them. */
const targetsOf = ({ fight: { timeline }, library }: Context) => {
  const { group, statuses } = timeline;
  if (group === undefined) return () => ({ statuses, foe: undefined });
  const foes = foesOf(group, library);
  return (t: number) => {
    const at = firedAt(group, t) ?? 0;
    return { statuses: group.enemies[at]?.statuses ?? [], foe: foes[at] };
  };
};

/** Each shot: its pellets by crit tier, the stacks it changed, its damage, and its pellets to open. */
export const shotRows = (shots: readonly Shot[], context: Context): readonly LogRow[] => {
  const targetAt = targetsOf(context);
  return shots.map((shot) => {
    const id = `shot-${String(shot.number)}`;
    const pellets = byPellet(shot.hits);
    const isDrawn = shot.hits.every(({ critTier }) => critTier !== undefined);
    const { foe, statuses } = targetAt(shot.t);
    const changes = changesAt(statuses, shot.t, context.library);
    return {
      id,
      kind: 'shots',
      t: shot.t,
      order: 1,
      time: formatSeconds(shot.t),
      label: `${capitalised(context.words.shot)} ${String(shot.number)}`,
      ...(foe && { foe }),
      what: tiersWords(pellets, shot, context.words),
      ...(isDrawn && { tiers: pellets.map(([first]) => tierOf(first?.critTier ?? 0).color) }),
      stacks: changes.length > 0 ? changes : ['No status'],
      damage: formatShort(shot.hits.reduce((sum, hit) => sum + dealtBy(hit), 0)),
      children: pelletRows(shot, context, id),
    };
  });
};
