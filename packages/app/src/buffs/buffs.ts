import type { Trigger } from '@abacus/data/schema/condition';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { formatBonus } from '@/format/numbers';

import { amountOf, typeName, wordFor } from './bucketWords';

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

/** The player can reload by casting it instead: Resupply, Blood Forge. */
export const reloadsByCast = (module: Module) => module.reloadsByCast === true;

/** What a stack is, where an effect counts them: Vicious Bond's is a companion's hit. */
const STACK_WORDS: Partial<Readonly<Record<Trigger, string>>> = {
  onCompanionHit: 'a hit',
  whileThroughShields: 'a shield',
  whileCompanionAttacks: 'for each companion hit',
};

const perStack = ({ value, condition }: Effect) => {
  if (typeof value === 'number' || !value.times.includes('stack')) return '';
  const word = condition === undefined ? undefined : STACK_WORDS[condition.trigger];
  return ` ${word ?? 'a stack'}`;
};

/** Its caster's ability strength and duration (100% where absent). */
type Caster = { readonly strength: number; readonly duration?: number | undefined };

/** An effect's value as its caster has it, at most its cap: Blood Gambit's +200% multishot. */
const valueAt = ({ value }: Effect, { strength, duration = 1 }: Caster) => {
  if (typeof value === 'number') return value;
  const strong = value.value * (value.times.includes('abilityStrength') ? strength : 1);
  const at = strong * (value.times.includes('abilityDuration') ? duration : 1);
  return Math.min(at, value.max ?? Infinity);
};

const saying = (effect: Effect, value: number) =>
  `${amountOf(effect, value)} ${wordFor(effect.bucket) ?? 'damage'}${perStack(effect)}`;

/** What one effect gives at its caster's strength: "+45% damage", "2.5x damage", "-15% armor a hit". */
export const effectGives = (effect: Effect, strength: number) =>
  saying(effect, valueAt(effect, { strength }));

/** A weapon's tags that effects' filters read: its slot, classes and compat tags. */
export const weaponTagsOf = (weapon: Weapon): ReadonlySet<string> =>
  new Set([weapon.slot, ...weapon.class, ...(weapon.compatTags ?? [])]);

const reaches = ({ filter }: Effect, tags: ReadonlySet<string>) =>
  (filter?.attackTags?.some((tag) => tags.has(tag)) ?? true) &&
  !(filter?.exceptTags ?? []).some((tag) => tags.has(tag));

/** Its first effect that reaches these tags, with those adding to it on its bucket, or its first. */
const effectsGive = (effects: readonly Effect[], caster: Caster, tags?: ReadonlySet<string>) => {
  const reaching = effects.filter((effect) => tags !== undefined && reaches(effect, tags));
  const [first] = reaching.length > 0 ? reaching : effects;
  if (first === undefined) return undefined;
  const adds = first.op === 'STACKING_MULTIPLY' || first.op === 'ADD';
  const addsTo = ({ bucket, op }: Effect) => adds && bucket === first.bucket && op === first.op;
  const same = reaching.filter(addsTo);
  const all = same.length > 0 ? same : [first];
  return saying(
    first,
    all.reduce((sum, effect) => sum + valueAt(effect, caster), 0),
  );
};

type GivesAt = {
  readonly element?: DamageType | undefined;
  readonly tags?: ReadonlySet<string> | undefined;
  readonly duration?: number | undefined;
};

/**
 * What it gives at max rank and strength, by its effects that reach a weapon of these tags
 * (`weaponTagsOf`), or its first extra hit, of the element picked: "+122.5% faction damage".
 */
export const givesOf = (
  module: Module,
  strength: number,
  { element, tags, duration }: GivesAt = {},
) => {
  const effects = effectsGive(module.effects, { strength, duration }, tags);
  if (effects !== undefined) return effects;
  if (module.auras !== undefined) return `${formatBonus(module.auras.strength)} aura strength`;
  const [spawn] = module.spawns ?? [];
  if (spawn === undefined) return '';
  const pct = spawn.pct * (spawn.scalesWithAbilityStrength === true ? strength : 1);
  return `${formatBonus(pct)} as ${typeName(element ?? spawn.damageType)}`;
};
