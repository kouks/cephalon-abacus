import type { HitTrace } from '@abacus/engine';

import { type AttackWords, capitalised, counted } from '@/format/attackWords';
import { formatDamage, formatShare, formatStat } from '@/format/numbers';
import type { NameOf } from '@/format/warnings';
import { tierOf } from '@/graphs/tiers';
import { pelletsIn } from '@/sample/shots';

import { chainOf, totalsOf } from './chain';
import { totalOf } from './shot';

/** Pellets that landed alike: of one crit tier, on one part, every factor the same. */
export type PelletGroup = {
  readonly id: string;
  /** "White · body", or a pellet of its own in expected value, "Pellet 3 · head". */
  readonly label: string;
  /** "3 pellets · 91 each". */
  readonly detail: string;
  /** Its crit tier's, where the run drew one. */
  readonly color?: string;
  /** "One of the 3 white pellets on the body". */
  readonly title: string;
  /** "The 3 alike", where it is more or less than one. */
  readonly many?: string;
  /** Extra hits a module spawned, not pellets (`extraGroupsOf`). */
  readonly isExtra?: true;
  readonly hits: readonly HitTrace[];
};

const keyOf = ({ critTier, part, factors }: HitTrace) =>
  [
    critTier ?? '',
    part?.id ?? '',
    ...factors.map(({ name, type, value }) => `${name}${type ?? ''}=${String(value)}`),
  ].join(' ');

/** What names the groups: each part, and the weapon's word for a pellet, a melee weapon's hit. */
type Naming = { readonly nameOf: NameOf; readonly words: AttackWords };

/** What sets them apart from the shot's others: their crit tier, or in expected value the pellet. */
const whichOf = (hits: readonly HitTrace[], word: string) => {
  const tier = hits[0]?.critTier;
  if (tier !== undefined)
    return { ...tierOf(tier), kind: `${tierOf(tier).label.toLowerCase()} ${word}` };
  const pellets = new Set(hits.map(({ pellet }) => pellet));
  const [pellet = 0] = pellets;
  const label = pellets.size === 1 ? `${capitalised(word)} ${String(pellet + 1)}` : '';
  return { label, kind: word };
};

/** "The 3 alike", or how likely the one is in expected value. */
const manyOf = (count: number) => {
  if (count > 1) return { many: `The ${formatStat(count)} alike` };
  return count < 1 ? { many: `As likely as it is, ${formatShare(count)}` } : {};
};

/** The words of pellets that landed alike, by the first of them. */
const groupOf = (
  hits: readonly HitTrace[],
  index: number,
  { nameOf, words }: Naming,
): PelletGroup => {
  const [first] = hits;
  const count = pelletsIn(hits);
  const part = nameOf(first?.part?.id ?? 'body').toLowerCase();
  const { label, kind, ...tier } = whichOf(hits, words.pellet);
  const each = formatDamage(first === undefined ? 0 : totalOf(first));
  return {
    id: `group-${String(index)}`,
    label: label === '' ? part : `${label} · ${part}`,
    detail: `${counted(count, words.pellet)} · ${count > 1 ? `${each} each` : each}`,
    ...tier,
    title:
      count > 1
        ? `One of the ${formatStat(count)} ${kind}s on the ${part}`
        : `The ${kind} on the ${part}`,
    ...manyOf(count),
    hits,
  };
};

/** A shot's pellets that landed alike, by crit tier, then as they came. */
export const groupsOf = (pellets: readonly HitTrace[], naming: Naming) => {
  const groups = new Map<string, HitTrace[]>();
  for (const hit of pellets) groups.set(keyOf(hit), [...(groups.get(keyOf(hit)) ?? []), hit]);
  return [...groups.values()]
    .toSorted((a, b) => (a[0]?.critTier ?? 0) - (b[0]?.critTier ?? 0))
    .map((hits, index) => groupOf(hits, index, naming));
};

/** A group's factor table: its first pellet's chain, its total, and the group's where it is more or less than one. */
export const factorTableOf = (
  { title, many, hits, isExtra }: PelletGroup,
  { nameOf, words }: Naming,
) => {
  const [first] = hits;
  if (first === undefined) return undefined;
  const chain = chainOf(first, nameOf);
  return {
    ...(isExtra ? { kind: 'hit' as const } : { pellet: words.pellet }),
    title,
    columns: chain.types.map((id) => ({ id, label: nameOf(id) })),
    rows: chain.rows,
    ones: chain.ones,
    totals: [
      {
        label: isExtra ? 'One hit' : `One ${words.pellet}`,
        ...totalsOf([{ perType: first.perType }], chain.types),
      },
      ...(many === undefined ? [] : [{ label: many, ...totalsOf(hits, chain.types) }]),
    ],
  };
};
