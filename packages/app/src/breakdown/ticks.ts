import type { DotTrace, HitTrace } from '@abacus/engine';

import { statusTypeOf } from '@/damage/damageIcons';
import { formatShort, formatMultiplier, formatPartial } from '@/format/numbers';
import { shownTicks } from '@/format/shownTicks';
import type { NameOf } from '@/format/warnings';

import { type ChainRow, fromOf, isOne, product } from './chain';
import { nameOfFactor } from './factors';
import { seedRows } from './seed';

/** A DoT the shot set off, by its status, and apart where an extra hit inflicted it (T-110). */
export type TickGroup = {
  readonly id: string;
  /** "Poison", or "Poison · from the extra hit". */
  readonly label: string;
  /** "109 a tick · 6 ticks": its likely tick, and how many. */
  readonly detail: string;
  /** "A Poison tick", or "A Poison tick, off the extra hit". */
  readonly title: string;
  readonly status: string;
  /** Its likeliest proc, whose tick the table shows, and the pellet that set it off. */
  readonly dot: DotTrace;
  readonly hit: HitTrace;
};

type Ticked = { readonly dot: DotTrace; readonly hit: HitTrace; readonly weight: number };

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

const keyOf = ({ dot }: Ticked) => `${dot.status}${dot.extraFaction === undefined ? '' : ' extra'}`;

const counted = (count: number, word: string) =>
  `${String(count)} ${word}${count === 1 ? '' : 's'}`;

const articleOf = (name: string) => (/^[AEIOU]/.test(name) ? 'An' : 'A');

/** A group's words, by the likeliest of its procs, and its tick as likely as each is. */
const groupOf = (own: readonly Ticked[], index: number, nameOf: NameOf): TickGroup => {
  const likeliest = own.reduce((top, each) => (each.weight > top.weight ? each : top));
  const { dot, hit } = likeliest;
  const tick =
    sum(own.map((each) => each.weight * shownTicks(each.dot).damage)) /
    sum(own.map((each) => each.weight));
  const name = nameOf(dot.status);
  const isExtra = dot.extraFaction !== undefined;
  return {
    id: `tick-${String(index)}`,
    label: isExtra ? `${name} · from the extra hit` : name,
    detail: `${formatShort(tick)} a tick · ${counted(shownTicks(dot).ticks, 'tick')}`,
    title: `${articleOf(name)} ${name} tick${isExtra ? ', off the extra hit' : ''}`,
    status: name,
    dot,
    hit,
  };
};

/** The DoTs the shot's pellets set off that tick, a group for each status, as they came. */
export const tickGroupsOf = (
  pellets: readonly HitTrace[],
  nameOf: NameOf,
): readonly TickGroup[] => {
  const ticked = pellets
    .flatMap((hit) =>
      hit.dots.map((dot) => ({ dot, hit, weight: (hit.share ?? 1) * dot.chance * dot.count })),
    )
    .filter(({ dot, weight }) => weight > 0 && dot.times.length > 0);
  const keys = [...new Set(ticked.map(keyOf))];
  return keys.map((key, index) =>
    groupOf(
      ticked.filter((each) => keyOf(each) === key),
      index,
      nameOf,
    ),
  );
};

/** The tick's factors, each a row: the seed as a number, the rest as multipliers over the tick so far. */
const rowsOf = ({ dot, hit }: TickGroup, nameOf: NameOf) => {
  let sofar = 1;
  const rows: ChainRow[] = [];
  const ones: string[] = [];
  for (const name of new Set(dot.factors.map((factor) => factor.name))) {
    const own = dot.factors.filter((factor) => factor.name === name);
    const value = product(own.map((factor) => factor.value));
    if (name === 'seed') {
      sofar = value;
      rows.push(...seedRows({ dot, hit }, value, nameOf));
    } else if (isOne(value)) ones.push(nameOfFactor(own));
    else {
      sofar *= value;
      const cell = { value: formatMultiplier(value), sofar: formatPartial(sofar) };
      rows.push({
        name: nameOfFactor(own),
        from: fromOf(hit, own, { nameOf, weak: '' }),
        cells: [cell],
      });
    }
  }
  return { rows, ones };
};

/** A tick's table: its factors in its one column, one tick, and all its ticks where more than one. */
export const tickTableOf = (group: TickGroup, nameOf: NameOf) => {
  const { dot, status } = group;
  const ticks = dot.times.length;
  return {
    kind: 'tick' as const,
    title: group.title,
    columns: [{ id: statusTypeOf(status) ?? dot.status, label: status }],
    ...rowsOf(group, nameOf),
    totals: [
      { label: 'One tick', cells: [formatPartial(dot.damage)] },
      ...(ticks > 1
        ? [
            {
              label: `The ${String(ticks)} ticks${dot.atOnce === true ? ', at once' : ''}`,
              cells: [formatPartial(dot.damage * ticks)],
            },
          ]
        : []),
    ],
  };
};
