import type { Contribution, Factor } from '@abacus/engine';

import { formatBonus, formatDamage, formatFlat, formatMultiplier } from '@/format/numbers';
import type { NameOf } from '@/format/warnings';

type Final = `final.${string}`;

/** Each factor of the chain in words, so a new one doesn't build without its name. */
const FACTOR_WORDS: Readonly<Record<Exclude<Factor['name'], Final>, string>> = {
  base: 'Base damage',
  share: 'Share',
  faction: 'Faction',
  crit: 'Crit',
  attrition: 'Attrition',
  bodyPart: 'Body part',
  range: 'Range',
  falloff: 'Falloff',
  ramp: 'Spool',
  multishot: 'Multishot',
  combo: 'Combo',
  sniperCombo: 'Sniper combo',
  stance: 'Stance',
  landing: 'Landing',
  radialFalloff: 'Blast falloff',
  vulnerability: 'Weakness',
  layer: 'Layer',
  armor: 'Armor',
  amplifier: 'Amplifier',
  overguard: 'Overguard',
  // It goes above 1x where a debuff makes the enemy take more (ABA-360).
  reduction: 'Damage taken',
  least: 'Least damage',
  gate: 'Gate',
  attenuation: 'Attenuation',
  adaptation: 'Adaptation',
  hitCap: 'Hit cap',
  // The seed and the tick's +1 (BIBLE §8), where the stacks show the seed alone.
  seed: 'Seed + 1',
  onBreak: 'On break',
  coefficient: 'Coefficient',
  element: 'Element',
  headshot: 'Headshot',
  statusDamage: 'Status damage',
};

const isFinal = (name: Factor['name']): name is Final => name.startsWith('final.');

export const factorWords = (name: Factor['name']) =>
  isFinal(name) ? `Final, ${name.slice('final.'.length)}` : FACTOR_WORDS[name];

/** A factor's name: a final multiplier's the modules' that made it ("Melee Careen"), else its words. */
export const nameOfFactor = (own: readonly Factor[]) => {
  const name = own[0]?.name ?? 'base';
  const sources = isFinal(name)
    ? [...new Set(own.flatMap(({ effects }) => effects.map(({ source }) => source.name)))]
    : [];
  return sources.length > 0 ? sources.join(', ') : factorWords(name);
};

/** The type a debuff makes the enemy take more of, where it is one: " Cold" for Hakchum's. */
const typeTaken = (bucket: string) => {
  const type = /^enemy\.damageByType\.(.+)$/.exec(bucket)?.[1];
  return type === undefined ? '' : ` ${type.charAt(0).toUpperCase()}${type.slice(1)}`;
};

/**
 * A module's part in a factor: "Primed Point Blank +165% (2 of 4 stacks)", "Hakchum (in its storm)
 * +150% Cold".
 */
export const describeEffect = ({ source, bucket, op, value, conditional }: Contribution) => {
  const bonus = op === 'ADD' || op === 'OVERRIDE' ? formatFlat(value) : formatBonus(value);
  const stacks =
    conditional === undefined ? '' : ` (${conditional.stacks} of ${conditional.maxStacks} stacks)`;
  return `${source.name} ${bonus}${typeTaken(bucket)}${stacks}`;
};

/** Damage is a number, every other factor a multiplier. */
export const formatFactor = ({ name, value }: Factor) =>
  name === 'base' || name === 'seed' ? formatDamage(value) : formatMultiplier(value);

const isOne = ({ name, value }: Factor) => name !== 'base' && name !== 'seed' && value === 1;

/** Each factor as a row, and whether it is at 1x, which changes nothing and folds away. */
export const factorRows = (factors: readonly Factor[], nameOf: NameOf) =>
  factors.map((factor, index) => ({
    key: `${String(index)} ${factor.name} ${factor.type ?? ''}`,
    name: nameOfFactor([factor]),
    type: factor.type === undefined ? 'All' : nameOf(factor.type),
    value: formatFactor(factor),
    from: factor.effects.map(describeEffect).join(', '),
    isOne: isOne(factor),
  }));
