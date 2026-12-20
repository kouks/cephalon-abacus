import type { Conditional, Source } from '@/build/types';
import type { Fought } from '@/timeline/fight';
import { damageOf, tickDamageOf } from '@/timeline/series';
import { uptimesOf } from '@/timeline/uptime';

import type { GroupTally } from './groupTally';
import type { Held } from './held';

/** What dealt damage: the weapon's own hits, a module's extra hits, or a status's ticks. */
export type DamageSource =
  | { readonly kind: 'direct' }
  | { readonly kind: 'extra'; readonly source: Source }
  | { readonly kind: 'ticks'; readonly status: string };

/** What was up: a status on the enemy, or a switch or buff of the build (BIBLE §13). */
export type UpThing =
  | { readonly kind: 'status'; readonly status: string }
  | { readonly kind: 'switch'; readonly key: string; readonly source: Source };

/** Sums by key, each with what it is the sum of. */
export type Sums<What> = ReadonlyMap<string, { readonly what: What; readonly value: number }>;

/**
 * One fight's sums, which add up over runs: how long it lasted, the damage of each source, the hits
 * of each crit tier, and the seconds and stack-seconds each status and switch was up.
 */
export type Tally = {
  readonly lasted: number;
  readonly sources: Sums<DamageSource>;
  readonly tiers: Sums<number>;
  readonly up: Sums<UpThing>;
  readonly stacks: Sums<UpThing>;
  /** A group fight's enemies, and what they took (BIBLE §18). Absent: one enemy. */
  readonly group?: GroupTally;
};

type Summing<What> = Map<string, { readonly what: What; readonly value: number }>;

export const sumInto = <What>(sums: Summing<What>, [key, what]: [string, What], value: number) =>
  sums.set(key, { what, value: (sums.get(key)?.value ?? 0) + value });

const sourceOf = (extraOf: Source | undefined): [string, DamageSource] =>
  extraOf === undefined
    ? ['direct', { kind: 'direct' }]
    : [`extra:${extraOf.id}`, { kind: 'extra', source: extraOf }];

const sourcesOf = ({ hits, ticks }: Fought): Sums<DamageSource> => {
  const sums: Summing<DamageSource> = new Map();
  for (const hit of hits) sumInto(sums, sourceOf(hit.hit.trace.extraOf), damageOf(hit));
  for (const tick of ticks) {
    sumInto(
      sums,
      [`ticks:${tick.status}`, { kind: 'ticks', status: tick.status }],
      tickDamageOf(tick),
    );
  }
  return sums;
};

/** The weapon's own hits by crit tier: as much of a pellet as each is, as likely as its tier. */
const tiersOf = ({ hits }: Fought): Sums<number> => {
  const sums: Summing<number> = new Map();
  const own = hits.filter(({ hit }) => hit.trace.extraOf === undefined);
  for (const { amount, hit } of own) {
    for (const { tier, chance } of hit.tiers) sumInto(sums, [String(tier), tier], amount * chance);
  }
  return sums;
};

type Of = {
  readonly lasted: number;
  readonly conditionals: readonly Conditional[];
  readonly held: readonly Held[];
};

/** How long what the fight held was up, until its step to none, and its stack-seconds. */
const heldUp = ({ steps: [on, off] }: Held, lasted: number) => {
  const up = Math.min(off?.t ?? lasted, lasted);
  return { up, stacks: up * (on?.value ?? 0) };
};

/** Each status's and switch's seconds up and stack-seconds; a switch the build doesn't name is left out. */
const upOf = ({ kept }: Fought, { lasted, conditionals, held }: Of) => {
  const { statuses, switches } = uptimesOf(kept, lasted);
  const named = new Map(conditionals.map(({ key, source }) => [key, source]));
  const up: Summing<UpThing> = new Map();
  const stacks: Summing<UpThing> = new Map();
  const add = (entry: [string, UpThing], value: { up: number; stacks: number }) => {
    sumInto(up, entry, value.up);
    sumInto(stacks, entry, value.stacks);
  };
  for (const [status, value] of statuses)
    add([`status:${status}`, { kind: 'status', status }], value);
  for (const [key, value] of switches) {
    const source = named.get(key);
    if (source !== undefined) add([`switch:${key}`, { kind: 'switch', key, source }], value);
  }
  for (const each of held) {
    const { key, source } = each;
    add([`switch:${key}`, { kind: 'switch', key, source }], heldUp(each, lasted));
  }
  return { up, stacks };
};

/** One fight's sums. */
export const tallyOf = (fought: Fought, of: Of): Tally => ({
  lasted: of.lasted,
  sources: sourcesOf(fought),
  tiers: tiersOf(fought),
  ...upOf(fought, of),
});
