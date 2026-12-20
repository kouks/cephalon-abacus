import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Collected } from '@/build/types';
import { type EnemyStats, enemyStats } from '@/enemy/scaleEnemy';
import { roundingOf } from '@/enemy/whole';
import { defenceOf } from '@/resolve/defence';
import { partsOf } from '@/resolve/parts';
import { findTarget } from '@/resolve/target';

import { cutShield } from './shieldCapacity';

/** An enemy's max health at its level, less what the Steel Path multiplies it by. */
const offSteelPath = (stats: EnemyStats | undefined) => {
  const { value = 0, terms = [] } = stats?.health ?? {};
  return value / (terms.find(({ name }) => name === 'steelPath')?.value ?? 1);
};

/**
 * The enemy as the scenario has it: who it is, its stats at its level, less what the build's
 * effects take off them, and what a hit meets.
 */
export const enemyOf = (enemy: Scenario['enemy'], library: Library, collected: Collected) => {
  const target = findTarget(enemy.id, library, enemy.faction);
  const stats = cutShield(enemyStats(enemy, library), collected, library);
  const { layer, left, broken } = enemy;
  const armorRounding = roundingOf('armor', library);
  const rules = library.damageTypes;
  const found = library.enemies.get(enemy.id);
  const { attenuation, adaptation } = found ?? {};
  const defence = defenceOf({
    ...{ layer, left, broken, stats, rules, armorRounding },
    ...{ attenuation, adaptation, adapted: enemy.adapted },
    parts: partsOf(found, stats, enemy.parts),
    reduction: found?.damageReduction,
  });
  return { target, stats, defence, health: offSteelPath(stats) };
};
