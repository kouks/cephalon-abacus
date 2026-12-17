import type { Trigger } from '@abacus/data/schema/condition';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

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

/** An effect's value at its caster's strength, at most its cap: Blood Gambit's +200% multishot. */
const valueAt = ({ value }: Effect, strength: number) => {
  if (typeof value === 'number') return value;
  const at = value.value * (value.times.includes('abilityStrength') ? strength : 1);
  return Math.min(at, value.max ?? Infinity);
};

const saying = (effect: Effect, value: number) =>
  `${amountOf(effect, value)} ${wordFor(effect.bucket) ?? 'damage'}${perStack(effect)}`;

/** What one effect gives at its caster's strength: "+45% damage", "2.5x damage", "-15% armor a hit". */
export const effectGives = (effect: Effect, strength: number) =>
  saying(effect, valueAt(effect, strength));

/** A weapon's tags that effects' filters read: its slot, classes and compat tags. */
export const weaponTagsOf = (weapon: Weapon): ReadonlySet<string> =>
  new Set([weapon.slot, ...weapon.class, ...(weapon.compatTags ?? [])]);

const reaches = ({ filter }: Effect, tags: ReadonlySet<string>) =>
  (filter?.attackTags?.some((tag) => tags.has(tag)) ?? true) &&
  !(filter?.exceptTags ?? []).some((tag) => tags.has(tag));

/** Its first effect that reaches these tags, with those adding to it on its bucket, or its first. */
const effectsGive = (effects: readonly Effect[], strength: number, tags?: ReadonlySet<string>) => {
  const reaching = effects.filter((effect) => tags !== undefined && reaches(effect, tags));
  const [first] = reaching.length > 0 ? reaching : effects;
  if (first === undefined) return undefined;
  const adds = first.op === 'STACKING_MULTIPLY' || first.op === 'ADD';
  const addsTo = ({ bucket, op }: Effect) => adds && bucket === first.bucket && op === first.op;
  const same = reaching.filter(addsTo);
  const all = same.length > 0 ? same : [first];
  return saying(
    first,
    all.reduce((sum, effect) => sum + valueAt(effect, strength), 0),
  );
};

type GivesAt = {
  readonly element?: DamageType | undefined;
  readonly tags?: ReadonlySet<string> | undefined;
};

/**
 * What it gives at max rank and strength, by its effects that reach a weapon of these tags
 * (`weaponTagsOf`), or its first extra hit, of the element picked: "+122.5% faction damage".
 */
export const givesOf = (module: Module, strength: number, { element, tags }: GivesAt = {}) => {
  const effects = effectsGive(module.effects, strength, tags);
  if (effects !== undefined) return effects;
  const [spawn] = module.spawns ?? [];
  if (spawn === undefined) return '';
  const pct = spawn.pct * (spawn.scalesWithAbilityStrength === true ? strength : 1);
  return `${formatBonus(pct)} as ${typeName(element ?? spawn.damageType)}`;
};
