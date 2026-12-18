import type { Library } from '@abacus/data/load/library';

import type { BuiltAttack } from '@/build/buildAttack';
import type { LayersLeft } from '@/resolve/applyHit';
import type { TierDealt } from '@/resolve/dealtOnLayers';
import { dealtOnLayers } from '@/resolve/dealtOnLayers';
import type { Defence } from '@/resolve/defence';
import type { HitResult } from '@/resolve/resolveHit';
import { countsPicked } from '@/resolve/merged';
import { resolveHit } from '@/resolve/resolveHit';
import { metEnemy } from '@/resolve/statusTypes';
import type { Roller } from '@/resolve/roller';
import type { Target, TargetPart } from '@/resolve/target';

import type { EnemyState } from './enemyState';
import { takenFrom } from './enemyState';
import type { Broken, Outcomes } from './broken';
import { bothBroken, brokenBy, leftAfter, NOTHING_BROKEN } from './broken';
import { branchesOf, opened } from './gate';
import { adaptedAfter, receivedBy, shatteredBy } from './adapt';
import { asDrawn, critDrawn } from './drawnTier';
import { partsAfter } from './parts';
import { extrasLanded } from './extraHits';
import { procsAdded } from './procsAdded';
import { rampsAfter } from './ramp';
import type { Statuses } from './statuses';
import { stacksOn, statusTypesAt } from './statuses';
import type { Capped } from './statusRules';
import type { Strike } from './strikes';
import { partsPicked } from './strikes';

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

type Outcome = {
  readonly hits: readonly PelletHit[];
  /** What is left after each outcome, with how much of the pellet it is. */
  readonly left: Outcomes;
  /** How likely it broke each layer, from what there was where it landed. */
  readonly broken: Broken;
};

type Struck = {
  readonly pellet: Pellet;
  readonly fight: Fight;
  /** The statuses the pellet meets, if not those on the enemy now: those before the pull. */
  readonly seen?: Statuses | undefined;
  /** How far a beam has ramped up. Absent: all the way, or no beam. */
  readonly ramp?: number | undefined;
};

/** The layers it meets, how much of the pellet this is, and how many pellets it sums if merged. */
type Meeting = { readonly defence: Defence; readonly weight: number; readonly multishot: number };

/** The pellet on each part it lands on, and the crit tier it shows there, as the roller picks them. */
const landedOn = (state: EnemyState, strike: Strike, struck: Struck & Meeting): Outcome => {
  const { pellet, fight, seen, defence, weight } = struck;
  const { roller, target } = fight;
  const meets = seen ?? state.statuses;
  const taken = takenFrom({ ...state, statuses: meets }, fight.library);
  const statusTypes = statusTypesAt(meets, state.at);
  const parts = partsPicked(roller, strike.parts, weight);
  const { distance, reach, missBy, followThrough } = strike;
  const outcomes = [...parts].map(([{ part, built: forPart }, amount]) => {
    const built = metEnemy(forPart, { taken, statusTypes, stacks: stacksOn(meets, state.at) });
    const { ramp, multishot } = struck;
    const at = { target, part, distance, reach, missBy, ramp, multishot, followThrough };
    const all = dealtOnLayers(built, at, defence);
    const tiers = roller.pick(new Map(all.map((tier) => [tier, tier.chance])), amount);
    const resolved = resolveHit(built, { ...at, defence, roller, crit: critDrawn(tiers) });
    const { hit, dealt } = asDrawn({ hit: resolved, dealt: all }, tiers);
    const trace = { ...hit.trace, t: state.at, pellet: pellet.index };
    const making = { at: state.at, pellet: pellet.index, built, forPart, hit, defence, roller };
    const extras = [...tiers].map(([tier, share]) =>
      extrasLanded({ tier, share }, { ...making, landing: at }),
    );
    return {
      hits: [
        { pellet: pellet.index, amount, hit: { ...hit, trace }, dealt, built: forPart, part },
        ...extras.flatMap((extra) => extra.hits),
      ],
      left: extras.map(({ share, left }) => [share, left] as const),
    };
  });
  const left = outcomes.flatMap((each) => each.left);
  const broken = brokenBy(defence.left, left);
  return { hits: outcomes.flatMap(({ hits }) => hits), left, broken };
};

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
