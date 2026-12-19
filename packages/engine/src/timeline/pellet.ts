import type { Library } from '@abacus/data/load/library';

import type { BuiltAttack } from '@/build/buildAttack';
import type { LayersLeft } from '@/resolve/applyHit';
import type { TierDealt } from '@/resolve/dealtOnLayers';
import type { Defence } from '@/resolve/defence';
import type { HitResult } from '@/resolve/resolveHit';
import { countsPicked } from '@/resolve/merged';
import type { Roller } from '@/resolve/roller';
import type { Target, TargetPart } from '@/resolve/target';

import type { EnemyState } from './enemyState';
import { bothBroken, leftAfter, NOTHING_BROKEN } from './broken';
import { branchesOf, opened } from './gate';
import { adaptedAfter, receivedBy, shatteredBy } from './adapt';
import { landedOn, type Outcome, type Struck } from './landedOn';
import { partsAfter } from './parts';
import { procsAdded } from './procsAdded';
import { rampsAfter } from './ramp';
import type { Capped } from './statusRules';
import type { Strike } from './strikes';

/** The enemy as the library and the scenario have it, and how the hits are rolled. */
export type Fight = {
  readonly target: Target;
  readonly defence: Defence;
  /** All of each layer it has at its level: what a status's proc on break is a share of. */
  readonly most: LayersLeft;
  readonly library: Library;
  readonly enemy: Capped;
  readonly roller: Roller;
};

/** One pellet's hit on one part: how much of it there is (a share in expected value), and its outcome. */
export type PelletHit = {
  readonly pellet: number;
  readonly amount: number;
  readonly hit: HitResult;
  readonly dealt: readonly TierDealt[];
  /** The attack as built for the part, without the statuses on the enemy, which its procs' ticks read. */
  readonly built: BuiltAttack;
  /** The part it landed on. */
  readonly part: TargetPart;
};

/** Which pellet of the pull, and how much of one: 1, or a share of the last in expected value. */
export type Pellet = { readonly index: number; readonly weight: number };

/**
 * The pellet on the enemy as it finds it: with the shield gate's window open, or shut (BIBLE §10),
 * and a beam's merged pellets, as many as it rolls (BIBLE §6). In expected value it is a mix of them,
 * as likely as each; drawn, the roller picks one.
 */
const landed = (state: EnemyState, strike: Strike, struck: Struck): Outcome => {
  const { fight, pellet } = struck;
  const ways = branchesOf(state, fight.defence);
  const picked = fight.roller.pick(new Map(ways.map((way) => [way, way.weight])), pellet.weight);
  const outcomes = [...picked].flatMap(([{ defence }, share]) =>
    [...countsPicked(strike.built, fight.roller, share)].map(([multishot, weight]) =>
      landedOn(state, strike, { ...struck, defence, weight, multishot }),
    ),
  );
  return {
    hits: outcomes.flatMap(({ hits }) => hits),
    left: outcomes.flatMap(({ left }) => left),
    broken: outcomes.reduce((sofar, { broken }) => bothBroken(sofar, broken), NOTHING_BROKEN),
  };
};

/**
 * One pellet against the enemy as it is (BIBLE §3): it reads what is left of each layer and the
 * statuses on it, and writes back what it applied and the procs it added. In expected value it is a
 * mix of every part and crit tier it can land on; drawn, the roller picks one of each.
 */
export const strikePellet = (state: EnemyState, strike: Strike, struck: Struck) => {
  const { hits, left, broken } = landed(state, strike, struck);
  const scale = strike.built.stats.statusDuration.value;
  const statuses = procsAdded(state, { hits, scale }, struck.fight);
  const ramps = rampsAfter(state, statuses, {
    ...struck.fight,
    assumptions: strike.built.assumptions,
  });
  const after = shatteredBy({ ...state, left: leftAfter(state.left, left), statuses, ramps }, hits);
  const adapted = adaptedAfter(partsAfter(after, hits), receivedBy(hits), struck.fight.defence);
  return { state: opened(adapted, broken.shield), hits, broken };
};
