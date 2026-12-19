import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { type AttackWords, counted } from '@/format/attackWords';
import { formatShort, formatShare, formatStat } from '@/format/numbers';
import { damagePartsOf } from '@/damage/damageIcons';
import type { DealtTableProps } from '@/graphs/DealtTable/DealtTable';
import type { Range } from '@/graphs/time';
import { theme } from '@/theme/Theme.css';
import { defined } from '@/ui/props';

import { type Dealt, dealtIn, type Line, sum } from './dealtIn';
import { type Split, SPLITS } from './dealtLines';
import { pelletsIn, shotsOf } from './shots';

/** What a cell says where the line has nothing to count: an extra hit's uptime. */
const DASH = '–';

const FIRST: Readonly<Record<Split, string>> = {
  source: 'Source',
  tier: 'Crit tier',
  type: 'Damage type',
  enemy: 'Enemy',
  reached: 'Reached',
};

/** The columns of a split that counts no hits: what a group's enemies took is known by step alone. */
const COLUMNS: Partial<Record<Split, DealtTableProps['columns']>> = {
  enemy: ['dps'],
  reached: ['enemies', 'dps'],
};

/** "In 9 to 12 s · 5 shots · 45 pellets", or "The whole run · …"; a melee weapon's swings and hits. */
const wordsOf = (dealt: Dealt, { window, words }: Of) => {
  const shots = shotsOf(dealt.hits);
  const pellets = pelletsIn(shots.flatMap(({ hits }) => hits));
  const { from, until } = dealt.range;
  const when =
    window === undefined ? 'The whole run' : `In ${formatStat(from)} to ${formatStat(until)} s`;
  return [when, counted(shots.length, words.shot), counted(pellets, words.pellet)].join(' · ');
};

const or = (value: number | undefined, format: (value: number) => string) =>
  value === undefined ? DASH : format(value);

/** Whether DamageText marks the name, so it needs no swatch. */
const isMarked = (label: string) => damagePartsOf(label).some(({ type }) => type !== undefined);

type Of = {
  readonly window?: Range | undefined;
  readonly split: Split;
  readonly words: AttackWords;
};

/** What a line counts beside its damage. */
const countsOf = (line: Line) => {
  const hits = line.hits !== undefined && line.hits > 0 ? line.hits : undefined;
  return {
    hits: or(hits, formatStat),
    average: or(hits && line.amount / hits, formatShort),
    most: or(line.most, formatShort),
    crit: or(line.crit, formatShare),
    uptime: or(line.uptime, formatShare),
    enemies: or(line.enemies, formatStat),
  };
};

/** What the window dealt, split by source, crit tier, damage type, enemy or whom it reached: a row each, its parts under it, and the total. */
export const dealtTableOf = (fight: SimulationResult, library: Library, of: Of) => {
  const dealt = dealtIn(fight, library, of.window);
  const lines = SPLITS[of.split](dealt).filter(({ amount }) => amount > 0);
  const total = sum(lines.map(({ amount }) => amount));
  const seconds = dealt.range.until - dealt.range.from;
  const dps = (amount: number) => formatShort(seconds > 0 ? amount / seconds : 0);
  const rowOf = (line: Line): DealtRow => {
    const fraction = total > 0 ? line.amount / total : 0;
    return {
      id: line.id,
      label: line.label,
      color: line.color ?? theme.color.text.muted,
      hasSwatch: line.color !== undefined && !isMarked(line.label),
      fraction,
      cells: {
        share: formatShare(fraction),
        amount: formatShort(line.amount),
        ...countsOf(line),
        dps: dps(line.amount),
      },
      ...defined({ foe: line.foe, children: line.children?.map(rowOf) }),
    };
  };
  return {
    words: wordsOf(dealt, of),
    first: FIRST[of.split],
    ...defined({ columns: COLUMNS[of.split] }),
    rows: lines.map(rowOf),
    total: { share: formatShare(total > 0 ? 1 : 0), amount: formatShort(total), dps: dps(total) },
  };
};

type DealtRow = DealtTableProps['rows'][number];
