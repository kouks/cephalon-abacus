import type { HitTrace } from '@abacus/engine';

import {
  formatDamage,
  formatMultiplier,
  formatSeconds,
  formatShare,
  formatStat,
} from '@/format/numbers';
import type { NameOf } from '@/format/warnings';

const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);

/** What a hit dealt: the sum of its types. */
export const totalOf = ({ perType }: HitTrace) => sum(perType.values());

const factorOf = ({ factors }: HitTrace, name: 'bodyPart' | 'crit') =>
  factors.find((factor) => factor.name === name)?.value ?? 1;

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

/** The shot's pellets by the body part's and crit's multipliers, as the trace has them. */
export const pelletRows = (pellets: readonly HitTrace[]) => {
  const keyOf = (hit: HitTrace) =>
    `Body part ${formatMultiplier(factorOf(hit, 'bodyPart'))}, crit ${formatMultiplier(factorOf(hit, 'crit'))}`;
  const counts = new Map(tally(pellets, keyOf, () => 1));
  return tally(pellets, keyOf, totalOf).map(([key, total]) => {
    const count = counts.get(key) ?? 1;
    return [key, String(count), formatDamage(total / count), formatDamage(total)];
  });
};

/** What each damage type dealt across the pellets, and its share. */
export const typeRows = (pellets: readonly HitTrace[], nameOf: NameOf) => {
  const all = sum(pellets.map(totalOf));
  return tally(
    pellets.flatMap(({ perType }) => [...perType]),
    ([type]) => type,
    ([, value]) => value,
  ).map(([type, value]) => [
    nameOf(type),
    formatDamage(value),
    formatShare(all > 0 ? value / all : 0),
  ]);
};

/** The statuses the pellets proc, and how many: shares in expected value. */
export const procRows = (pellets: readonly HitTrace[], nameOf: NameOf) =>
  tally(
    pellets.flatMap(({ procs }) => procs),
    ({ status }) => status,
    ({ count }) => count,
  ).map(([status, count]) => [nameOf(status), formatStat(count)]);

/** Each DoT a pellet's proc starts, by crit tier: its tick and how many it ticks. */
export const dotRows = (pellets: readonly HitTrace[], nameOf: NameOf) =>
  pellets.flatMap(({ dots }) =>
    dots.map(({ status, tier, chance, damage, times }) => [
      nameOf(status),
      String(tier),
      formatShare(chance),
      formatDamage(damage),
      String(times.length),
    ]),
  );

/** The extra hits the shot made, by the module that made them. */
export const extraRows = (extras: readonly HitTrace[]) =>
  tally(extras, ({ extraOf }) => extraOf?.name ?? '', totalOf).map(([name, total]) => [
    name,
    formatDamage(total),
  ]);

/** The build's switches as the shot fired: "Galvanized Hell 2 of 4", those met first. */
export const buffWords = ([first]: readonly HitTrace[]) =>
  (first?.switches ?? [])
    .toSorted((a, b) => Number(b.stacks > 0) - Number(a.stacks > 0))
    .map(
      ({ source, stacks, maxStacks }) =>
        `${source.name} ${formatStat(stacks)} of ${String(maxStacks)}`,
    );

/** The enemy as the shot met it: the layer, and its armor. */
export const stateWords = ([first]: readonly HitTrace[], nameOf: NameOf) =>
  first === undefined
    ? []
    : [
        `At ${formatSeconds(first.t)}`,
        `On ${nameOf(first.layer)}`,
        ...(first.armor === undefined ? [] : [`Armor ${formatDamage(first.armor)}`]),
      ];
