import type { Contribution } from '@/build/types';
import type { ExpectedShot } from '@/resolve/expectedShot';
import { factor } from '@/resolve/factors/factor';
import type { Factor, FactorName } from '@/trace/hitTrace';

/** One damage type of one hit: how much of a swing it is, and the factors that make it. */
type Term = { readonly weight: number; readonly factors: readonly Factor[] };

export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

const productOf = (factors: readonly Factor[]) =>
  factors.reduce((product, { value }) => product * value, 1);

/** The same bonus, from each hit that has it, once. */
export const unique = (effects: readonly Contribution[]) => [
  ...new Map(effects.map((each) => [JSON.stringify(each), each])).values(),
];

/**
 * A hit's types, each weighed by its share of the hit's shares, with the shares added up as one
 * factor and the shot's pellets as another: so each factor is one for all of a hit's types, and a
 * type's damage is still the product of its factors.
 */
const termsOf = (factors: readonly Factor[], weight: number, pellets: Factor): readonly Term[] => {
  const shares = factors.filter(({ name }) => name === 'share');
  const effects = shares.flatMap((each) => each.effects);
  const total = factor('share', sum(shares.map(({ value }) => value)), effects);
  const isFor = (type: Factor['type']) => (each: Factor) =>
    each.name !== 'share' && (each.type === undefined || each.type === type);
  return shares.map(({ type, value }) => ({
    weight: total.value === 0 ? 0 : (weight * value) / total.value,
    factors: [pellets, total, ...factors.filter(isFor(type))],
  }));
};

/**
 * The base, multishot, then the rest in the order of the chain (BIBLE §3): a name only some hits
 * have (a stance's slam's combo) comes after the last of theirs before it.
 */
const namesOf = (terms: readonly Term[]): readonly FactorName[] => {
  const names: FactorName[] = ['base', 'multishot'];
  for (const { factors } of terms) {
    let at = 0;
    for (const { name } of factors) {
      if (!names.includes(name)) names.splice(at + 1, 0, name);
      at = Math.max(at, names.indexOf(name));
    }
  }
  return names;
};

/** A term with each name's factors in it in turn, the rest at 1. */
const runningOf = ({ weight, factors }: Term, names: readonly FactorName[]) => {
  let running = weight;
  return names.map((name) => {
    running *= productOf(factors.filter((each) => each.name === name));
    return running;
  });
};

const effectsNamed = (terms: readonly Term[], name: FactorName) =>
  unique(
    terms.flatMap(({ factors }) =>
      factors.flatMap((each) => (each.name === name ? each.effects : [])),
    ),
  );

type Swing = {
  /** The shots a swing fires: a firing mode's shot and those it sets off, or a stance combo's. */
  readonly shots: readonly ExpectedShot[];
  /** How many swings they are: a firing mode's shot is one, a combo its swings. */
  readonly swings: number;
  /** What changes the pellets a shot fires. */
  readonly multishot: readonly Contribution[];
};

/**
 * A swing's own hits as factors, with what they deal (BIBLE §15): each name's is what they deal
 * with it and the names before it in, the rest at 1, over what they deal without it, so the factors
 * are exact whatever the hits are, and their product is what they deal. The base is per swing.
 */
export const swingFactors = ({ shots, swings, multishot }: Swing) => {
  const terms = shots.flatMap(({ pellets, hits }) =>
    hits.flatMap(({ share, hit }) =>
      termsOf(hit.trace.factors, share, factor('multishot', pellets, multishot)),
    ),
  );
  const names = namesOf(terms);
  const running = terms.map((term) => runningOf(term, names));
  let before = swings;
  const factors = names.map((name, index) => {
    const dealt = sum(running.map((each) => each[index] ?? 0));
    const value = before === 0 ? 1 : dealt / before;
    before = dealt;
    return factor(name, value, effectsNamed(terms, name));
  });
  return { factors, dealt: before };
};
