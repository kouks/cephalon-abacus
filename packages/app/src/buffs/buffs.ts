import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';

import { formatBonus, formatMultiplier } from '@/format/numbers';
import type { Option } from '@/ui/options';

/**
 * A Warframe arcane: one whose effects name the weapons they reach (`filter.attackTags`), as the
 * importer writes them; a weapon arcane's reach its own weapon alone.
 */
export const isWarframeArcane = (module: Module) =>
  module.kind === 'arcane' &&
  module.effects.length > 0 &&
  module.effects.every(({ filter }) => filter?.attackTags !== undefined);

/**
 * The sections of the buff picker, in order, and what goes in each. A Warframe arcane goes in the
 * Warframe's own slots.
 */
const SECTIONS: readonly (readonly [string, (module: Module) => boolean])[] = [
  ['Abilities and blessings', (module) => module.kind === 'buff'],
  ['Debuffs', (module) => module.kind === 'enemyDebuff'],
];

const sectionOf = (module: Module) => SECTIONS.findIndex(([, has]) => has(module));

/** What the player can put in a fight, by section and name. */
export const buffOptions = (modules: readonly Module[]) =>
  modules
    .map((module) => ({ module, section: sectionOf(module) }))
    .filter(({ section }) => section >= 0)
    .sort((a, b) => a.section - b.section || a.module.name.localeCompare(b.module.name))
    .map(({ module, section }): Option => ({
      id: module.id,
      label: module.name,
      section: SECTIONS[section]?.[0] ?? '',
    }));

const scales = ({ value }: Effect) =>
  typeof value !== 'number' && value.times.includes('abilityStrength');

/** It scales with its caster's ability strength (BIBLE §13). */
export const scalesWithStrength = (module: Module) =>
  module.effects.some(scales) ||
  (module.spawns ?? []).some(({ scalesWithAbilityStrength }) => scalesWithAbilityStrength === true);

/** What a bucket is called on a chip, by its name's start; any other is damage. */
const WORDS: readonly (readonly [string, string])[] = [
  ['crit.chance', 'crit chance'],
  ['crit.damage', 'crit damage'],
  ['fireRate', 'fire rate'],
  ['multishot', 'multishot'],
  ['damage.faction', 'faction damage'],
];

export const wordFor = (bucket: string) => WORDS.find(([start]) => bucket.startsWith(start))?.[1];

/** A value as its op gives it: "+45%", or "2.5x" where it multiplies. */
export const amountOf = ({ op }: Effect, value: number) => {
  if (op === 'MULTIPLY') return formatMultiplier(1 + value);
  if (op === 'OVERRIDE') return formatMultiplier(value);
  return formatBonus(value);
};

const typeName = (type: string) =>
  type === 'chosen' ? 'an element' : `${type[0]?.toUpperCase() ?? ''}${type.slice(1)}`;

/** What one effect gives at its caster's strength: "+45% damage", "2.5x damage". */
export const effectGives = (effect: Effect, strength: number) => {
  const at = scales(effect) ? strength : 1;
  const value = (typeof effect.value === 'number' ? effect.value : effect.value.value) * at;
  return `${amountOf(effect, value)} ${wordFor(effect.bucket) ?? 'damage'}`;
};

/**
 * What it gives at max rank and its caster's strength, said by its first effect, or its first
 * extra hit: "+122.5% faction damage", "12.25x damage", "+30% as Toxin".
 */
export const givesOf = (module: Module, strength: number): string => {
  const [effect] = module.effects;
  if (effect !== undefined) return effectGives(effect, strength);
  const [spawn] = module.spawns ?? [];
  if (spawn === undefined) return '';
  const pct = spawn.pct * (spawn.scalesWithAbilityStrength === true ? strength : 1);
  return `${formatBonus(pct)} as ${typeName(spawn.damageType)}`;
};
