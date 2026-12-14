import type { Trigger } from '@abacus/data/schema/condition';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';

import { formatBonus, formatFlat, formatMultiplier } from '@/format/numbers';

/**
 * A Warframe arcane: one whose effects name the weapons they reach (`filter.attackTags`), as the
 * importer writes them; a weapon arcane's reach its own weapon alone.
 */
export const isWarframeArcane = (module: Module) =>
  module.kind === 'arcane' &&
  module.effects.length > 0 &&
  module.effects.every(({ filter }) => filter?.attackTags !== undefined);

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
  ['enemy.damage', 'damage taken'],
  ['enemy.armor', 'armor'],
];

const typeName = (type: string) =>
  type === 'chosen' ? 'an element' : `${type[0]?.toUpperCase() ?? ''}${type.slice(1)}`;

/** What Resupply's ammo can be, in the wiki's order; the fight starts with Viral (ABA-366). */
export const CHOSEN_ELEMENTS = [
  'heat',
  'cold',
  'electricity',
  'toxin',
  'blast',
  'radiation',
  'gas',
  'magnetic',
  'viral',
  'corrosive',
] as const satisfies readonly DamageType[];

export const DEFAULT_ELEMENT: DamageType = 'viral';

export const ELEMENT_OPTIONS = CHOSEN_ELEMENTS.map((id) => ({ id, label: typeName(id) }));

/** Its extra hit is of an element its caster picks: Resupply's. */
export const choosesElement = (module: Module) =>
  (module.spawns ?? []).some(({ damageType }) => damageType === 'chosen');

/** A reload clears its extra hit, so the player can reload by casting it instead: Resupply. */
export const reloadsByCast = (module: Module) =>
  (module.spawns ?? []).some(({ clearedByReload }) => clearedByReload === true);

/**
 * "crit chance", "damage taken", "Cold taken" for what one type of damage does to the enemy, or
 * "Electricity" for an element added to the weapon.
 */
export const wordFor = (bucket: string) => {
  const type = /^enemy\.damageByType\.(.+)$/.exec(bucket)?.[1];
  if (type !== undefined) return `${typeName(type)} taken`;
  const element = /^damage\.element\.(.+)$/.exec(bucket)?.[1];
  if (element !== undefined) return typeName(element);
  return WORDS.find(([start]) => bucket.startsWith(start))?.[1];
};

/** A value as its op gives it: "+45%", "2.5x" where it multiplies, "-400" off the armor. */
export const amountOf = ({ op, bucket }: Effect, value: number) => {
  if (op === 'MULTIPLY') return formatMultiplier(1 + value);
  if (op === 'OVERRIDE') return formatMultiplier(value);
  return op === 'ADD' && bucket === 'enemy.armor' ? formatFlat(value) : formatBonus(value);
};

/** What a stack is, where an effect counts them: Vicious Bond's is a companion's hit. */
const STACK_WORDS: Partial<Readonly<Record<Trigger, string>>> = {
  onCompanionHit: 'a hit',
  whileThroughShields: 'a shield',
};

const perStack = ({ value, condition }: Effect) => {
  if (typeof value === 'number' || !value.times.includes('stack')) return '';
  const word = condition === undefined ? undefined : STACK_WORDS[condition.trigger];
  return ` ${word ?? 'a stack'}`;
};

/** What one effect gives at its caster's strength: "+45% damage", "2.5x damage", "-15% armor a hit". */
export const effectGives = (effect: Effect, strength: number) => {
  const at = scales(effect) ? strength : 1;
  const value = (typeof effect.value === 'number' ? effect.value : effect.value.value) * at;
  return `${amountOf(effect, value)} ${wordFor(effect.bucket) ?? 'damage'}${perStack(effect)}`;
};

/**
 * What it gives at max rank and its caster's strength, said by its first effect, or its first
 * extra hit, of the element picked where its caster picks one: "+122.5% faction damage", "12.25x
 * damage", "+30% as Toxin".
 */
export const givesOf = (module: Module, strength: number, element?: DamageType): string => {
  const [effect] = module.effects;
  if (effect !== undefined) return effectGives(effect, strength);
  const [spawn] = module.spawns ?? [];
  if (spawn === undefined) return '';
  const pct = spawn.pct * (spawn.scalesWithAbilityStrength === true ? strength : 1);
  return `${formatBonus(pct)} as ${typeName(element ?? spawn.damageType)}`;
};
