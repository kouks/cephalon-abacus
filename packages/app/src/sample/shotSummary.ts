import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { type AttackWords, counted } from '@/format/attackWords';
import { formatShort } from '@/format/numbers';
import { shownTicks } from '@/format/shownTicks';
import { tierOf } from '@/graphs/tiers';

import { typeColor } from './bars';
import { sum } from './dealtIn';
import { dealtBy, pelletsIn, type Shot } from './shots';

type Hit = SimulationResult['trace'][number];

/** A part of the shot's damage, as a share of its bar, and what it dealt. */
const partOf = (
  base: { id: string; label: string; color: string },
  amount: number,
  total: number,
) => ({
  ...base,
  value: total > 0 ? amount / total : 0,
  amount,
});

/** Each crit tier the run drew for the pellets, how many, and what they dealt. */
const tierPartsOf = (hits: readonly Hit[], total: number) =>
  [...new Set(hits.flatMap(({ critTier }) => (critTier === undefined ? [] : [critTier])))]
    .sort((a, b) => a - b)
    .map((tier) => {
      const own = hits.filter(({ critTier }) => critTier === tier);
      const { label, color } = tierOf(tier);
      const base = { id: `tier-${String(tier)}`, label: `${label} × ${String(own.length)}`, color };
      return partOf(base, sum(own.map(dealtBy)), total);
    });

const typePartsOf = (hits: readonly Hit[], library: Library, total: number) =>
  [...library.damageTypes.values()]
    .map(({ id, name }) => {
      const amount = sum(hits.map((hit) => (hit.share ?? 1) * (hit.perType.get(id) ?? 0)));
      return partOf({ id, label: name, color: typeColor(id, library) }, amount, total);
    })
    .filter(({ value }) => value > 0);

const statusName = (status: string, library: Library) =>
  library.statuses.get(status)?.name ?? status;

const ticksWords = ({ damage, ticks }: ReturnType<typeof shownTicks>) =>
  `${formatShort(damage)} a tick, ${counted(ticks, 'tick')}`;

type Naming = { readonly library: Library; readonly words: AttackWords };

/** Drawn, each DoT a pellet set off: "Bleed from pellet 9 · 62 a tick, 6 ticks", or hit 9 of a swing. */
const drawnDots = (hits: readonly Hit[], { library, words }: Naming) =>
  hits.flatMap(({ dots, pellet }) =>
    dots.map(({ status, count, tier, ...dot }) => ({
      id: `${String(pellet)}-${status}-${String(tier)}`,
      label: `${count === 1 ? '' : `${String(count)} `}${statusName(status, library)} from ${words.pellet} ${String(pellet + 1)}`,
      detail: ticksWords(shownTicks(dot)),
    })),
  );

/** In expected value, each status's DoTs together: how many procs, and their average tick. */
const expectedDots = (hits: readonly Hit[], library: Library) => {
  const dots = hits.flatMap(({ dots: own, share = 1 }) =>
    own.map((dot) => ({
      ...shownTicks(dot),
      status: dot.status,
      weight: share * dot.chance * dot.count,
    })),
  );
  return [...new Set(dots.map(({ status }) => status))].map((status) => {
    const own = dots.filter((dot) => dot.status === status);
    const procs = sum(own.map(({ weight }) => weight));
    const damage =
      procs > 0 ? sum(own.map(({ weight, damage: tick }) => weight * tick)) / procs : 0;
    return {
      id: status,
      label: `${counted(procs, 'proc')} of ${statusName(status, library)}`,
      detail: ticksWords({ damage, ticks: Math.max(0, ...own.map(({ ticks }) => ticks)) }),
    };
  });
};

/** The shot in all: its damage in its pellets, by crit tier and by type, and the DoTs it set off. */
export const shotSummaryOf = ({ hits }: Shot, naming: Naming) => {
  const { library, words } = naming;
  const total = sum(hits.map(dealtBy));
  const isDrawn = hits.some(({ critTier }) => critTier !== undefined);
  return {
    total,
    words: `damage in ${counted(pelletsIn(hits), words.pellet)}`,
    tiers: tierPartsOf(hits, total),
    types: typePartsOf(hits, library, total),
    dots: isDrawn ? drawnDots(hits, naming) : expectedDots(hits, library),
  };
};
