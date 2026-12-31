import { must } from '@abacus/data/assert';
import { DAMAGE_TYPES } from '@abacus/data/schema/damageType';
import type { Observed, Tolerance } from '@abacus/data/schema/goldenFixture';
import type { Colour } from '@abacus/data/schema/goldenObserved';
import { COLOURS } from '@abacus/data/schema/goldenObserved';
import type { AttackMetrics } from '@abacus/engine';

import { compareAtOnce } from './atOnce';
import type { Comparison } from './comparison';
import { compareBreaks } from './breaks';
import { comparePulses } from './pulses';
import { compareDepleted } from './depleted';
import { compareExtras } from './extras';
import { compareFiring } from './firing';
import { compareLayered } from './layered';
import { compareProjectiles } from './projectiles';
import type { Run } from './replay';
import { explainHit } from './explain';
import { compareTicks } from './ticks';

type Side = {
  readonly attack: AttackMetrics;
  readonly tolerance: Tolerance;
  readonly hitsOf?: string | undefined;
  readonly boosted?: boolean;
  readonly nearHead?: boolean;
};

/** The observed keys of a list, each with its value. */
const observedIn = <Key extends string>(
  keys: readonly Key[],
  map: Readonly<Partial<Record<Key, number>>> | undefined,
): readonly (readonly [Key, number])[] =>
  keys.flatMap((key) => {
    const value = map?.[key];
    return value === undefined ? [] : [[key, value] as const];
  });

/**
 * The one part that a fixture aims at, hit by the shot or by what it sets off. An explosion aimed at a
 * head hits it two ways, the one with headshot bonuses first (T-102).
 */
const hitOf = (
  { shots, attackId }: AttackMetrics,
  { hitsOf = attackId, nearHead }: Pick<Side, 'hitsOf' | 'nearHead'>,
) => {
  const fired = shots.find((entry) => entry.attackId === hitsOf);
  const { hits } = must(fired, `The shot sets off no "${hitsOf}"`).shot;
  const [first, second] = hits;
  if (hits.length > (hitsOf === attackId ? 1 : 2)) throw new Error('A fixture aims at one part');
  if (nearHead === true) must(second, `No headshot bonus reaches "${hitsOf}"`);
  return must(nearHead === true ? first : (second ?? first), 'The shot has a hit').hit;
};

const compareHit = (
  colour: Colour,
  observed: number,
  { attack, tolerance, boosted, ...which }: Side,
): Comparison => {
  const hit = hitOf(attack, which);
  const tier = hit.tiers.find(
    (entry) =>
      entry.tier === COLOURS.indexOf(colour) && (entry.boost !== undefined) === (boosted ?? false),
  );
  const comparison = {
    what: `${colour} hit${boosted ? ', boosted' : ''}`,
    observed,
    computed: tier?.total,
    tolerance: tolerance.hits ?? 0,
  };
  return tier === undefined
    ? { ...comparison, explain: () => `No ${colour} hit can happen at this crit chance` }
    : { ...comparison, explain: () => explainHit(hit, tier.total, observed) };
};

/** The arsenal's total counts every pellet, and its types don't. */
const compareTotal = (observed: number | undefined, { attack, tolerance }: Side) => {
  if (observed === undefined) return [];
  const { composition, stats } = attack;
  const raw = [...composition.types.values()].reduce((sum, { ratio }) => sum + ratio, 0);
  const computed = raw * composition.moddedBase.value * stats.multishot.value;
  return [{ what: 'arsenal total', observed, computed, tolerance: tolerance.arsenal ?? 0 }];
};

const compareArsenal = (observed: Observed, { attack, tolerance }: Side): readonly Comparison[] => {
  const { composition, stats } = attack;
  const within = tolerance.arsenal ?? 0;
  const damage = observedIn(DAMAGE_TYPES, observed.arsenalDamage).map(
    ([type, value]): Comparison => {
      const ratio = composition.types.get(type)?.ratio;
      const computed = ratio === undefined ? undefined : ratio * composition.moddedBase.value;
      return { what: `arsenal ${type}`, observed: value, computed, tolerance: within };
    },
  );
  const byName = new Map(Object.entries(stats));
  const others = Object.entries(observed.arsenal ?? {}).map(([name, value]): Comparison => {
    const computed = byName.get(name)?.value;
    return { what: `arsenal ${name}`, observed: value, computed, tolerance: within };
  });
  return [...damage, ...others];
};

const compareProcs = ({ neverProcs = [] }: Observed, { attack }: Side) =>
  neverProcs.map((type): Comparison => {
    const computed = attack.composition.procWeights.get(type) ?? 0;
    return { what: `${type} proc weight`, observed: 0, computed, tolerance: 0 };
  });

/**
 * The attack whose hits were read: the firing mode's, or a hit of a swing of its stance combo, its
 * first, the one `swingHit` counts to or the one of `hitsOf` (Exalted Blade's wave).
 */
const attackOf = (
  { swing, swingHit = 1, hitsOf }: Observed,
  { byAttack, attackId, stance }: Run['result'],
) => {
  if (swing !== undefined) {
    const hits = stance?.swings[swing - 1]?.hits ?? [];
    const hit = hits.find(({ attack }) => attack.attackId === hitsOf) ?? hits[swingHit - 1];
    return must(hit, `The scenario's stance combo has no swing ${String(swing)}`).attack;
  }
  const found = byAttack.find((attack) => attack.attackId === attackId);
  return must(found, 'The headline is of a firing mode');
};

/** Everything that was observed, against what the engine computes. */
export const compare = (
  observed: Observed,
  run: Run,
  tolerance: Tolerance,
): readonly Comparison[] => {
  const attack = attackOf(observed, run.result);
  const { hitsOf, boosted = false, nearHead = false } = observed;
  const side = { attack, tolerance, hitsOf, boosted, nearHead };
  return [
    ...observedIn(COLOURS, observed.hits).map(([colour, value]) => compareHit(colour, value, side)),
    ...compareArsenal(observed, side),
    ...compareTotal(observed.arsenalTotal, side),
    ...compareFiring(observed, { attack, stance: run.result.stance }, tolerance),
    ...compareProcs(observed, side),
    ...compareProjectiles(observed, attack),
    ...compareDepleted(observed, run),
    ...compareLayered(observed, run, tolerance),
    ...compareExtras(observed, attack, tolerance),
    ...compareAtOnce(observed, attack, tolerance),
    ...compareTicks(observed, () => hitOf(attack, side), tolerance.hits ?? 0),
    ...comparePulses(observed, run, tolerance),
    ...compareBreaks(observed, attack, tolerance.hits ?? 0),
  ];
};
