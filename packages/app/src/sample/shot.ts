import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { SimulationResult } from '@abacus/engine';

import { formatDamage, formatSeconds, formatShare, formatStat } from '@/format/numbers';
import { tierOf } from '@/graphs/tiers';
import { theme } from '@/theme/Theme.css';

import { byPellet, dealtBy, type Shot } from './shots';
import { windowsOf } from './windows';

type Hit = SimulationResult['trace'][number];

const EPSILON = 1e-6;

/** "At 9.71 s · magazine 3", where the run reloads at all. */
export const whereOf = (fight: SimulationResult, { t }: Shot) => {
  const magazines = windowsOf(fight).filter(({ id }) => id.startsWith('magazine-'));
  const index = magazines.findIndex(
    ({ range }) => range && t >= range.from - EPSILON && t <= range.until + EPSILON,
  );
  const at = `At ${formatSeconds(t)}`;
  return index < 0 ? at : `${at} · magazine ${String(index + 1)}`;
};

const sumOf = (hits: readonly Hit[], read: (hit: Hit) => number) =>
  hits.reduce((sum, hit) => sum + read(hit), 0);

/** "Bleed", or "2 Bleed"; in expected value how likely: "4% Bleed". */
const inflictsOf = (hits: readonly Hit[], library: Library) => {
  const counts = new Map<string, number>();
  for (const { procs, share = 1 } of hits) {
    for (const { status, count } of procs)
      counts.set(status, (counts.get(status) ?? 0) + share * count);
  }
  const isDrawn = hits.some(({ critTier }) => critTier !== undefined);
  return [...counts]
    .filter(([, count]) => count > 0)
    .map(([status, count]) => {
      const name = library.statuses.get(status)?.name ?? status;
      if (!isDrawn) return `${formatShare(count)} ${name}`;
      return count === 1 ? name : `${formatStat(count)} ${name}`;
    });
};

const typeRead = (type: DamageType) => (hit: Hit) =>
  (hit.share ?? 1) * (hit.perType.get(type) ?? 0);

/** Each damage type any pellet dealt, in the library's order, a value a pellet. */
const typeRowsOf = (pellets: readonly (readonly Hit[])[], library: Library) =>
  [...library.damageTypes.values()]
    .filter(({ id }) => pellets.some((hits) => sumOf(hits, typeRead(id)) > 0))
    .map(({ id, name }) => ({
      id,
      label: name,
      values: pellets.map((hits) => formatDamage(sumOf(hits, typeRead(id)))),
    }));

/** The shot's pellets as columns: each one's hit as a bar, its crit tier, its types, what it inflicted. */
export const pelletsOf = ({ hits }: Shot, library: Library) => {
  const pellets = byPellet(hits);
  const dealt = pellets.map((own) => sumOf(own, dealtBy));
  const most = Math.max(0, ...dealt);
  const tiers = hits.every(({ critTier }) => critTier !== undefined)
    ? pellets.map(([first]) => tierOf(first?.critTier ?? 0))
    : undefined;
  return {
    numbers: pellets.map(([first]) => String((first?.pellet ?? 0) + 1)),
    hits: dealt.map((value, index) => ({
      value: formatDamage(value),
      fraction: most > 0 ? value / most : 0,
      color: tiers?.[index]?.color ?? theme.color.text.muted,
    })),
    // In expected value a pellet is a mix of crit tiers, so it has none of its own.
    ...(tiers && { tiers }),
    types: typeRowsOf(pellets, library),
    inflicts: pellets.map((own) => inflictsOf(own, library)),
  };
};
