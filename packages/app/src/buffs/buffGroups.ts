import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { fits } from '@/mods/fits';

/** The buff picker's groups after All, in order: each buff and debuff is in one (ABA-359). */
export const BUFF_GROUPS = [
  { id: 'abilities', name: 'Abilities and passives' },
  { id: 'companion', name: 'Companion' },
  { id: 'vulnerability', name: 'Vulnerability' },
  { id: 'strips', name: 'Armor strips' },
] as const;

export type BuffGroup = (typeof BUFF_GROUPS)[number]['id'];

const isVulnerability = (bucket: string) =>
  bucket === 'enemy.damage' || bucket.startsWith('enemy.damageByType.');

const STRIPS: ReadonlySet<string> = new Set(['enemy.armor', 'armor.wear']);

/** The companion mods the library has as buffs and debuffs (ABA-346): the app's own list, not data. */
export const COMPANION_MODS: ReadonlySet<string> = new Set([
  'reinforced-bond',
  'tenacious-bond',
  'cats-eye',
  'anabolic-pollination',
  'vicious-bond',
  'sharpened-claws',
  'detect-vulnerability',
  'ambush',
  'tandem-bond',
  'charm',
]);

/**
 * A companion's mod, then a debuff by what it does to the enemy: more damage taken, or less armor.
 * The rest are abilities and passives.
 */
export const groupOf = ({ id, effects }: Module): BuffGroup => {
  if (COMPANION_MODS.has(id)) return 'companion';
  if (effects.some(({ bucket }) => isVulnerability(bucket))) return 'vulnerability';
  if (effects.some(({ bucket }) => STRIPS.has(bucket))) return 'strips';
  return 'abilities';
};

/** A buff or debuff the player can put in a fight with this weapon: one that reaches it. */
export const isBuffFor = (weapon: Weapon) => (module: Module) =>
  (module.kind === 'buff' || module.kind === 'enemyDebuff') && fits(module, weapon);

/** The modules a row each, but those of one exclusive group together, where the first of them is. */
export const rowsOf = (modules: readonly Module[]): readonly (readonly Module[])[] => {
  const seen = new Set<string>();
  return modules.flatMap((module) => {
    const { exclusiveGroup } = module;
    if (exclusiveGroup === undefined) return [[module]];
    if (seen.has(exclusiveGroup)) return [];
    seen.add(exclusiveGroup);
    return [modules.filter((each) => each.exclusiveGroup === exclusiveGroup)];
  });
};
