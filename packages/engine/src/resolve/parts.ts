import type { Enemy } from '@abacus/data/schema/enemy';

import type { EnemyStats } from '@/enemy/scaleEnemy';

import type { Dealt } from './shown';

/** What each part with health of its own has left, by the part's id (BIBLE §11). */
export type PartsLeft = ReadonlyMap<string, number>;

/**
 * Each part's health at the enemy's level, or what the scenario says it has left: a part that grows
 * does so as the enemy's health does from its base (T-43's Culverin canister).
 */
export const partsOf = (
  enemy: Enemy | undefined,
  stats: EnemyStats | undefined,
  left: Readonly<Record<string, number>> = {},
): PartsLeft | undefined => {
  const growth = enemy && stats ? stats.health.value / enemy.baseHealth : 1;
  const parts = (enemy?.bodyParts ?? []).flatMap(({ id, health }) =>
    health === undefined
      ? []
      : [[id, left[id] ?? health.amount * (health.grows ? growth : 1)] as const],
  );
  return parts.length === 0 ? undefined : new Map(parts);
};

/**
 * What a hit takes off the part it lands on: the whole number health shows for it, as a Crewman's
 * helmet keeps 99 after a hit that shows 1 on health (T-7), and a Culverin's canister at level 80
 * fits both of T-43's breaking hits only so.
 */
export const partLost = (dealt: readonly Dealt[]): number => {
  const health = dealt.find(({ layer }) => layer === 'health');
  return health === undefined ? 0 : (health.shown ?? Math.round(health.applied));
};

/** A part that breaks shows 2 × the hit − what it had left, each rounded; the enemy loses the hit (T-43). */
export const breakShown = (shown: number, partLeft: number): number =>
  2 * shown - Math.round(partLeft);

/** For the trace: the part a hit lands on and what it has left, where it has health of its own. */
export const partTraced = ({ id }: { readonly id: string }, parts: PartsLeft | undefined) => {
  const health = parts?.get(id);
  return health === undefined ? {} : { part: { id, health } };
};
