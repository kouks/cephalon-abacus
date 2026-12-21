import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Module } from '@abacus/data/schema/module';
import { rankShareOf } from '@abacus/data/schema/rankShare';
import type { ModuleInstance } from '@abacus/data/schema/scenario';

import type { Warning } from './types';

/**
 * A module in use, the share of its max-rank values it has at its rank, its caster's ability
 * strength, and the element picked.
 */
export type Equipped = {
  readonly module: Module;
  readonly share: number;
  /** Its rank, which some effects need (`fromRank`). */
  readonly rank: number;
  readonly strength: number;
  /** The build's ability range (ABA-606) and duration (T-121). Absent: 100%. */
  readonly range?: number;
  readonly duration?: number;
  readonly element?: DamageType;
};

type Outcome = { readonly equipped?: Equipped; readonly warning?: Warning };

/** A module the build has already, but for an Archon Shard: five of one are a build (its page). */
const findConflict = (module: Module, kept: readonly Equipped[]): Warning | undefined => {
  if (module.kind !== 'shard' && kept.some(({ module: other }) => other.id === module.id)) {
    return { code: 'duplicateModule', moduleId: module.id };
  }
  const { exclusiveGroup } = module;
  const rival = kept.find(
    ({ module: other }) => exclusiveGroup !== undefined && other.exclusiveGroup === exclusiveGroup,
  );
  if (rival === undefined) return undefined;
  return { code: 'exclusiveGroup', moduleId: module.id, keptId: rival.module.id };
};

type Equipping = {
  readonly modules: Library['modules'];
  /** The build's ability strength, for modules that don't name their caster's. */
  readonly strength: number;
  readonly range?: number;
  readonly duration?: number;
};

/** A module at its rank, with its caster's ability strength, or the build's, and its element. */
const equippedOf = (
  module: Module,
  { element, abilityStrength }: ModuleInstance,
  { strength, ...scale }: Omit<Equipping, 'modules'> & { readonly rank: number },
): Equipped => ({
  ...scale,
  module,
  share: rankShareOf(module, scale.rank),
  strength: abilityStrength ?? strength,
  ...(element === undefined ? {} : { element }),
});

const equipOne = (
  instance: ModuleInstance,
  { modules, ...scale }: Equipping,
  kept: readonly Equipped[],
): Outcome => {
  const { moduleId } = instance;
  const module = modules.get(moduleId);
  if (module === undefined) return { warning: { code: 'unknownModule', moduleId } };

  const conflict = findConflict(module, kept);
  if (conflict !== undefined) return { warning: conflict };

  const max = module.rank?.max ?? 0;
  const rank = instance.rank ?? max;
  const equipped = equippedOf(module, instance, { ...scale, rank: Math.min(rank, max) });
  return rank > max
    ? { equipped, warning: { code: 'rankAboveMax', moduleId, rank, max } }
    : { equipped };
};

/** The modules that take effect. Of two that exclude each other, the first one stays. */
export const equip = (instances: readonly ModuleInstance[], equipping: Equipping) => {
  const equipped: Equipped[] = [];
  const warnings: Warning[] = [];
  for (const instance of instances) {
    const outcome = equipOne(instance, equipping, equipped);
    if (outcome.equipped !== undefined) equipped.push(outcome.equipped);
    if (outcome.warning !== undefined) warnings.push(outcome.warning);
  }
  return { equipped, warnings };
};
