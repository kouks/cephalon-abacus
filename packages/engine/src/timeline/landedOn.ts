import { dealtOnLayers } from '@/resolve/dealtOnLayers';
import type { Defence } from '@/resolve/defence';
import { reachesTarget } from '@/resolve/factors/rangeFactor';
import { resolveHit } from '@/resolve/resolveHit';
import { metEnemy } from '@/resolve/statusTypes';

import { type Broken, brokenBy, type Outcomes } from './broken';
import { asDrawn, critDrawn } from './drawnTier';
import { type EnemyState, takenFrom } from './enemyState';
import { extrasLanded } from './extraHits';
import type { Fight, Pellet, PelletHit } from './pellet';
import { carriedOn } from './stackDot';
import { stacksOn, type Statuses, statusTypesAt } from './statuses';
import { landedShare, partsPicked, type Strike } from './strikes';

export type Outcome = {
  readonly hits: readonly PelletHit[];
  /** What is left after each outcome, with how much of the pellet it is. */
  readonly left: Outcomes;
  /** How likely it broke each layer, from what there was where it landed. */
  readonly broken: Broken;
};

export type Struck = {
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
export const landedOn = (state: EnemyState, strike: Strike, struck: Struck & Meeting): Outcome => {
  const { pellet, fight, seen, defence, weight } = struck;
  const { roller, target } = fight;
  const meets = seen ?? state.statuses;
  const taken = takenFrom({ ...state, statuses: meets }, fight.library);
  const statusTypes = statusTypesAt(meets, state.at);
  const parts = partsPicked(roller, strike.parts, weight);
  const landed = landedShare(parts, weight);
  const { distance, reach, passed } = strike;
  const outcomes = [...parts].map(([{ part, missBy, built: forPart }, amount]) => {
    const built = metEnemy(forPart, {
      ...{ taken, statusTypes, stacks: stacksOn(meets, state.at) },
      carried: () => carriedOn(meets, state.at),
    });
    const { ramp, multishot } = struck;
    const at = { target, part, distance, reach, missBy, ramp, multishot, passed, landed };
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
      // What misses leaves nothing of its own: the share that lands has worn it down by as much.
      left: reachesTarget(hit.trace.factors)
        ? extras.map(({ share, left }) => [share / landed, left] as const)
        : [],
    };
  });
  const left = outcomes.flatMap((each) => each.left);
  const broken = brokenBy(defence.left, left);
  return { hits: outcomes.flatMap(({ hits }) => hits), left, broken };
};
