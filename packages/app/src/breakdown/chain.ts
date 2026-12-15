import type { DamageType } from '@abacus/data/schema/damageType';
import type { Factor, HitTrace } from '@abacus/engine';

import { formatDamage, formatMultiplier, formatPartial, formatStat } from '@/format/numbers';
import type { NameOf } from '@/format/warnings';

import { extraBaseFrom } from './extraBase';
import { describeEffect, nameOfFactor } from './factors';

type Name = Factor['name'];

/** A type's cell: the factor's multiplier for it, and its damage so far. */
type Cell = { readonly value: string; readonly sofar?: string };

/** A factor of the chain: what made it, each type's cell, and all the types' damage so far. */
export type ChainRow = {
  readonly name: string;
  /** The modules that made it, one a line, or the chain's own words. */
  readonly from: readonly string[];
  readonly cells: readonly Cell[];
  readonly all?: string;
};

export const product = (values: readonly number[]) =>
  values.reduce((total, value) => total * value, 1);

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

export const isOne = (value: number) => Math.abs(value - 1) < 1e-9;

/** What a factor is in the chain's own words, where no module made it. */
const PLAIN: Partial<Record<Name, (hit: HitTrace, nameOf: NameOf, weak: string) => string>> = {
  base: () => 'The weapon’s damage',
  share: () => 'The weapon’s split',
  crit: ({ critTier }) => (critTier === undefined ? 'Each crit tier, as likely as it is' : ''),
  bodyPart: ({ part }, nameOf) => `The ${nameOf(part?.id ?? 'body').toLowerCase()}`,
  vulnerability: ({ layer }, nameOf, weak) => [nameOf(layer), weak].filter(Boolean).join(', '),
  layer: ({ layer }, nameOf) => nameOf(layer),
  armor: ({ armor }) => (armor === undefined ? '' : `${formatDamage(armor)} armor`),
  gate: () => 'The shield gate',
  coefficient: () => 'Its status’s share of the seed',
};

/** "weak to Impact", "resists Slash": the faction's weakness to each type. */
const weaknessWords = (types: readonly string[], values: readonly number[], nameOf: NameOf) => {
  const named = (has: (value: number) => boolean) =>
    types.filter((_, index) => has(values[index] ?? 1)).map(nameOf);
  const weak = named((value) => value > 1 + 1e-9);
  const strong = named((value) => value < 1 - 1e-9);
  return [
    weak.length > 0 ? `weak to ${weak.join(' and ')}` : '',
    strong.length > 0 ? `resists ${strong.join(' and ')}` : '',
  ]
    .filter(Boolean)
    .join(', ');
};

/** The modules that made the factor, or the chain's own words. */
export const fromOf = (
  hit: HitTrace,
  own: readonly Factor[],
  text: { nameOf: NameOf; weak: string },
) => {
  const effects = [...new Set(own.flatMap(({ effects: made }) => made.map(describeEffect)))];
  if (effects.length > 0) return effects;
  const [first] = own;
  if (first?.name === 'base' && hit.extraBase !== undefined)
    return extraBaseFrom(hit.extraBase, hit.extraOf);
  const plain = first === undefined ? undefined : PLAIN[first.name];
  return [plain?.(hit, text.nameOf, text.weak) ?? ''].filter(Boolean);
};

type RowOf = {
  readonly hit: HitTrace;
  readonly own: readonly Factor[];
  readonly types: readonly string[];
  readonly values: readonly number[];
  readonly sofar: readonly number[];
  readonly nameOf: NameOf;
};

/** A factor's row: base damage as a number, the rest as multipliers over the damage so far. */
const rowOf = ({ hit, own, types, values, sofar, nameOf }: RowOf): ChainRow => {
  const name = own[0]?.name ?? 'base';
  const isBase = name === 'base';
  const weak = name === 'vulnerability' ? weaknessWords(types, values, nameOf) : '';
  return {
    name: nameOfFactor(own),
    from: fromOf(hit, own, { nameOf, weak }),
    cells: values.map((value, index) =>
      isBase
        ? { value: formatStat(value) }
        : { value: formatMultiplier(value), sofar: formatPartial(sofar[index] ?? 0) },
    ),
    ...(!isBase && { all: formatPartial(sum(sofar)) }),
  };
};

/** Each type's product of a factor's parts: those for it, and those for every type. */
const valuesOf = (own: readonly Factor[], types: readonly string[]) =>
  types.map((type) =>
    product(own.filter((f) => f.type === undefined || f.type === type).map((f) => f.value)),
  );

/** The pellet's factors, each a row of what it does to each type, and the names of those at 1x. */
export const chainOf = (hit: HitTrace, nameOf: NameOf) => {
  const types = [...hit.perType.keys()];
  let sofar = types.map(() => 1);
  const rows: ChainRow[] = [];
  const ones: string[] = [];
  for (const name of new Set(hit.factors.map((factor) => factor.name))) {
    const own = hit.factors.filter((factor) => factor.name === name);
    const values = valuesOf(own, types);
    if (name !== 'base' && values.every(isOne)) ones.push(nameOfFactor(own));
    else {
      sofar = sofar.map((value, index) => value * (values[index] ?? 1));
      rows.push(rowOf({ hit, own, types, values, sofar, nameOf }));
    }
  }
  return { types, rows, ones };
};

/** Each type's damage of the hits, and all of it: one pellet, or a share of them each. */
export const totalsOf = (
  hits: readonly Pick<HitTrace, 'perType' | 'share'>[],
  types: readonly DamageType[],
) => {
  const byType = types.map((type) =>
    hits.reduce((total, { perType, share = 1 }) => total + share * (perType.get(type) ?? 0), 0),
  );
  return { cells: byType.map(formatPartial), all: formatPartial(sum(byType)) };
};
