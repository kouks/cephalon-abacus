import type { HitTrace } from '@abacus/engine';

import { formatShort, formatStat } from '@/format/numbers';
import { shownTicks } from '@/format/shownTicks';
import type { NameOf } from '@/format/warnings';

const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);

/** What a hit dealt: the sum of its types. */
export const totalOf = ({ perType }: HitTrace) => sum(perType.values());

/** Sums by key, in the order each key first came. */
const tally = <T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  valueOf: (item: T) => number,
) => {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(keyOf(item), (totals.get(keyOf(item)) ?? 0) + valueOf(item));
  return [...totals];
};

/** A status's DoTs from the pellets, each as likely as it is: its average tick, how many, and all they deal. */
const ticksOf = (pellets: readonly HitTrace[], status: string) => {
  const dots = pellets.flatMap(({ dots: own, share = 1 }) =>
    own
      .filter((dot) => dot.status === status)
      .map((dot) => ({ ...shownTicks(dot), weight: share * dot.chance * dot.count })),
  );
  const weight = sum(dots.map((dot) => dot.weight));
  if (weight === 0) return undefined;
  return {
    tick: formatShort(sum(dots.map((dot) => dot.weight * dot.damage)) / weight),
    ticks: String(Math.max(...dots.map(({ ticks }) => ticks))),
    all: formatShort(sum(dots.map((dot) => dot.weight * dot.damage * dot.ticks))),
  };
};

/** What the pellets set off: each status, its procs (shares in expected value), and the DoTs they tick. */
export const setOffRows = (pellets: readonly HitTrace[], nameOf: NameOf) =>
  tally(
    pellets.flatMap(({ procs, share = 1 }) => procs.map((proc) => ({ ...proc, share }))),
    ({ status }) => status,
    ({ count, share }) => count * share,
  ).map(([status, count]) => ({
    status: nameOf(status),
    procs: `${formatStat(count)} ${count === 1 ? 'proc' : 'procs'}`,
    ...ticksOf(pellets, status),
  }));

/** The extra hits the shot made, by the module that made them. */
export const extraRows = (extras: readonly HitTrace[]) =>
  tally(extras, ({ extraOf }) => extraOf?.name ?? '', totalOf).map(
    ([name, total]) => [name, formatShort(total)] as const,
  );

/** The build's switches as the shot fired: "Galvanized Hell", "2 of 4", those met first. */
export const buffsOf = ([first]: readonly HitTrace[]) =>
  (first?.switches ?? [])
    .toSorted((a, b) => Number(b.stacks > 0) - Number(a.stacks > 0))
    .map(({ source, stacks, maxStacks }) => ({
      name: source.name,
      stacks: `${formatStat(stacks)} of ${String(maxStacks)}`,
      isMet: stacks > 0,
    }));

/** A field of an attack in words: "statusChance" is "status chance". */
const fieldWords = (field: string) =>
  field.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);

/** The hooks that changed the pellets, each by what names it, and the fields it changed (BIBLE §14). */
const changedBy = (pellets: readonly HitTrace[], nameOf: NameOf) => {
  const changed = new Map<string, ReadonlySet<string>>();
  for (const { id, fields } of pellets.flatMap(({ hooks = [] }) => hooks))
    changed.set(id, new Set([...(changed.get(id) ?? []), ...fields]));
  return [...changed].map(
    ([id, fields]) => `${nameOf(id)} · ${[...fields].map(fieldWords).join(', ')}`,
  );
};

/** The enemy as the shot met it: the layer, and its armor; and the hooks that changed the shot. */
export const firedRows = (pellets: readonly HitTrace[], nameOf: NameOf) => {
  const [first] = pellets;
  if (first === undefined) return [];
  const changed = changedBy(pellets, nameOf);
  return [
    { term: 'Hit', value: nameOf(first.layer) },
    ...(first.armor === undefined ? [] : [{ term: 'Armor', value: formatShort(first.armor) }]),
    ...(changed.length === 0 ? [] : [{ term: 'Changed by', value: changed.join('; ') }]),
  ];
};
