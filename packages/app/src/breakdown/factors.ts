import type { Variable } from '@abacus/data/schema/effect';
import type { Contribution, Factor } from '@abacus/engine';

import {
  formatBonus,
  formatShort,
  formatFlat,
  formatMultiplier,
  formatShare,
  formatStat,
} from '@/format/numbers';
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
  followThrough: 'Follow-through',
  chain: 'Chain',
  spread: 'Spread',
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
  // The most any one hit or tick deals, 2,147,483,647 (ABA-665).
  instanceCap: 'Damage cap',
  // The seed and the tick's +1 (BIBLE §8), where the stacks show the seed alone.
  seed: 'Seed + 1',
  onBreak: 'On break',
  coefficient: 'Coefficient',
  element: 'Element',
  headshot: 'Headshot',
  statusDamage: 'Status damage',
  extraHits: 'Extra hits',
  fireRate: 'Fire rate',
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

/** A damage type's name from its id: "Cold". */
export const typeName = (type: string) => `${type.charAt(0).toUpperCase()}${type.slice(1)}`;

/** The type a debuff makes the enemy take more of, where it is one: " Cold" for Hakchum's. */
const typeTaken = (bucket: string) => {
  const type = /^enemy\.damageByType\.(.+)$/.exec(bucket)?.[1];
  return type === undefined ? '' : ` ${typeName(type)}`;
};

type Typed = Extract<Variable, `${string}:${string}`>;
type Kind = Exclude<Variable, Typed | 'stack' | `ability${string}`> | 'stacksOf' | 'statusChanceOf';

/** What a bonus that scales read, in words, so a new variable doesn't build without them (ABA-340). */
const READ_WORDS: Readonly<Record<Kind, (amount: number, type: string) => string>> = {
  stacksOf: (amount, type) => `${formatStat(amount)} ${type} stacks on the target`,
  statusChanceOf: (amount, type) => `${formatShare(amount)} ${type} status chance`,
  statusType: (amount) => `${formatStat(amount)} status types on the target`,
  comboTier: (amount) => `combo tier ${formatStat(amount)}`,
  health: (amount) => `${formatStat(amount)} health`,
  armor: (amount) => `${formatStat(amount)} armor`,
  shields: (amount) => `${formatStat(amount)} shields`,
  overshields: (amount) => `${formatStat(amount)} overshields`,
  energy: (amount) => `${formatStat(amount)} energy`,
  maxEnergy: (amount) => `${formatStat(amount)} max energy`,
  baseAoeRadius: (amount) => `a ${formatStat(amount)} m base radius`,
  magazine: (amount) => `a magazine of ${formatStat(amount)}`,
};

const isKind = (kind: string): kind is Kind => kind in READ_WORDS;

/** "from 10 Cold stacks on the target": what a value that scales read, if it does. */
export const readOf = ({ read }: Contribution) => {
  const [kind = '', type = ''] = read?.what.split(':') ?? [];
  return read === undefined || !isKind(kind)
    ? undefined
    : `from ${READ_WORDS[kind](read.amount, typeName(type))}`;
};

const readFrom = (effect: Contribution) => {
  const words = readOf(effect);
  return words === undefined ? '' : `, ${words}`;
};

/**
 * A module's part in a factor: "Primed Point Blank +165% (2 of 4 stacks)", "Hakchum (in its storm)
 * +150% Cold", "Melee Careen +150%, from 10 Cold stacks on the target".
 */
export const describeEffect = (effect: Contribution) => {
  const { source, bucket, op, value, conditional } = effect;
  const bonus = op === 'ADD' || op === 'OVERRIDE' ? formatFlat(value) : formatBonus(value);
  const stacks =
    conditional === undefined ? '' : ` (${conditional.stacks} of ${conditional.maxStacks} stacks)`;
  return `${source.name} ${bonus}${typeTaken(bucket)}${stacks}${readFrom(effect)}`;
};

/** Damage is a number, every other factor a multiplier. */
export const formatFactor = ({ name, value }: Factor) =>
  name === 'base' || name === 'seed' ? formatShort(value) : formatMultiplier(value);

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
