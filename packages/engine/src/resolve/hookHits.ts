import type { BuiltAttack } from '@/build/buildAttack';
import type { Spawn } from '@/build/spawns';
import type { AddedHit, Carried } from '@/hooks/registry';
import { HOOKS } from '@/hooks/registry';

import { expectedCrit } from './crit/critTiers';
import { seedOf } from './dot/seed';
import { statusDamageFactor } from './dot/statusDamage';
import { reachesTarget } from './factors/rangeFactor';
import type { HitResult } from './resolveHit';

type Hit = Pick<HitResult, 'trace' | 'tiers' | 'crit'>;

/**
 * What the hit behind a stack dealt before its types and its target, with its status damage, which is
 * what Melee Afflictions reads of it (its page's "Modded Base Damage"): none for a status that deals none.
 */
export const dealtBy = (
  { dots, procTotals }: Pick<BuiltAttack, 'dots' | 'procTotals'>,
  status: string,
  seed: number,
): number => {
  const dot = dots.get(status);
  return dot === undefined ? 0 : seed * statusDamageFactor(procTotals, dot).value;
};

/**
 * The statuses on the enemy once the hit has landed, its own procs among them, each with the mean of
 * what the hits behind its stacks dealt.
 * shortcut: stacks a scenario only counts (`enemy.statuses`) are taken as this hit's own; state them
 * as DoT stacks (`enemy.dots`) for theirs.
 */
const onEnemyAfter = (built: BuiltAttack, hit: Hit): ReadonlyMap<string, Carried> => {
  const { stacks = new Map<string, number>(), carried = new Map<string, Carried>() } = built;
  const { procs, factors } = hit.trace;
  const seed =
    seedOf(factors, built.assumptions) * expectedCrit(hit.tiers, hit.crit.multiplier.value);
  const inflicted = new Map(procs.map(({ status, count }) => [status, count]));
  const statuses = [...new Set([...stacks.keys(), ...carried.keys(), ...inflicted.keys()])];
  return new Map(
    statuses.flatMap((status) => {
      const own = dealtBy(built, status, seed);
      const kept = carried.get(status);
      const before = Math.max(stacks.get(status) ?? 0, kept?.stacks ?? 0);
      const added = inflicted.get(status) ?? 0;
      const count = before + added;
      const all = before * (kept?.dealt ?? own) + added * own;
      return count > 0 ? [[status, { stacks: count, dealt: all / count }] as const] : [];
    }),
  );
};

/**
 * An added hit as a spawn: flat damage, white, and the stacks it forces.
 * shortcut: each status's share is of its own damage type, as no test or page gives the hit's.
 */
const spawnOf = (
  { dealt, procs, likely }: AddedHit,
  source: Spawn['source'],
  typeOf: ReadonlyMap<string, Spawn['damageType']>,
): Spawn => {
  const flat = [...dealt.values()].reduce((sum, each) => sum + each, 0);
  const shares = new Map(
    [...dealt].flatMap(([status, each]) => {
      const type = typeOf.get(status);
      return type === undefined || type === 'weapon' || each <= 0 ? [] : [[type, each / flat]];
    }),
  );
  return {
    ...{ id: source.id, source, damageType: 'impact', flat, shares, pct: 1, chance: likely },
    ...{ forced: procs, procRule: 'never', critRule: 'never', factionRule: 'once' },
  };
};

/**
 * The extra hits the build's hooks add to a hit, from the statuses on the enemy as it left them
 * (BIBLE §14): Melee Afflictions' (T-139). None on Overguard, which no hit knocks down or lifts.
 */
export const hookSpawns = (built: BuiltAttack, hit: Hit): readonly Spawn[] => {
  const { procHooks, assumptions } = built;
  if (procHooks === undefined || hit.trace.layer === 'overguard') return [];
  return procHooks.ids.flatMap((id) => {
    const addHits = HOOKS.get(id)?.addHits;
    const source = procHooks.sources.get(id);
    if (addHits === undefined || source === undefined) return [];
    const faction = hit.trace.factors.find(({ name }) => name === 'faction')?.value ?? 1;
    const context = {
      on: onEnemyAfter(built, hit),
      share: procHooks.shares.get(id) ?? 1,
      seeded: (status: string, damage: number) => dealtBy(built, status, damage * faction),
      assumptions,
    };
    return addHits(context, hit.trace.procs).map((added) =>
      spawnOf(added, source, procHooks.typeOf),
    );
  });
};

/** The extra hits a hit can make, its hooks' last: none where it doesn't get to the target. */
export const spawnsOf = (built: BuiltAttack, hit: HitResult): readonly Spawn[] =>
  reachesTarget(hit.trace.factors) ? [...built.spawns, ...hookSpawns(built, hit)] : [];
