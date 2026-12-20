import type { Effect } from '@abacus/data/schema/effect';

import { formatBonus, formatFlat, formatMultiplier, formatShare } from '@/format/numbers';

/** What a bucket is called on a chip or an arcane, by its name's start; any other is damage. */
const WORDS: readonly (readonly [string, string])[] = [
  ['crit.chanceLeast', 'crit chance at least'],
  ['crit.chance', 'crit chance'],
  ['crit.damage', 'crit damage'],
  ['fireRate', 'fire rate'],
  ['multishot', 'multishot'],
  ['damage.faction', 'faction damage'],
  ['enemy.damage', 'damage taken'],
  ['enemy.armor', 'armor'],
  ['enemy.shield-capacity', 'shields'],
  ['enemy.status', 'status chance'],
  ['status.chance', 'status chance'],
  ['status.held.virus', 'Viral stacks'],
  ['reload', 'reload speed'],
  ['ammoEfficiency', 'ammo efficiency'],
  ['combo.chance', 'combo count chance'],
  ['combo.duration', 'seconds of combo'],
  ['combo.initial', 'initial combo'],
  ['combo.onCast', 'combo'],
  ['combo.perSecond', 'combo'],
  ['armor.wear', 'base armor stripped a hit'],
];

/** The buckets whose ADD is an amount, not a share: armor, seconds, combo hits and stacks. */
const AMOUNTS: ReadonlySet<string> = new Set([
  'enemy.armor',
  'armor.wear',
  'combo.duration',
  'combo.initial',
  'combo.onCast',
  'combo.perSecond',
  'status.held.virus',
]);

export const typeName = (type: string) =>
  type === 'chosen' ? 'an element' : `${type[0]?.toUpperCase() ?? ''}${type.slice(1)}`;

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
  if (bucket === 'crit.chanceLeast') return formatShare(value);
  if (bucket === 'crit.damageFlat') return `${formatFlat(value)}x`;
  if (op === 'MULTIPLY') return formatMultiplier(1 + value);
  if (op === 'OVERRIDE') return formatMultiplier(value);
  return op === 'ADD' && AMOUNTS.has(bucket) ? formatFlat(value) : formatBonus(value);
};
