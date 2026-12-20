import type { Source } from '@/build/types';
import type { Point } from '@/group/formations';
import { isInRange } from '@/resolve/factors/rangeFactor';
import { bodyOf } from '@/resolve/target';

import type { TimelineEvent } from './events';
import type { Context, Fighting } from './fighting';
import { foeNow, foeOf } from './foes';
import { landed } from './landing';
import type { Fight } from './pellet';
import { landingsOf, type Strike } from './strikes';
import { type Pulled, pullTrigger } from './trigger';

/** A point `metres` short of another, toward the player at the origin. */
export const shortOf = ({ x, y }: Point, metres: number): Point => {
  const away = Math.hypot(x, y);
  const share = away > 0 ? Math.max(away - metres, 0) / away : 0;
  return { x: x * share, y: y * share };
};

/** What hits of a strike as it reaches another enemy than its target: on its body (BIBLE §18). */
export const onBody = (strike: Strike, { target }: Fight): Strike => ({
  ...strike,
  parts: [{ part: bodyOf(target), share: landingsOf(strike).get(0) ?? 0, built: strike.built }],
});

/** Whether a strike gets as far as its enemy stands. */
export const inReach = ({ built, distance, reach }: Strike) =>
  isInRange(reach ?? built.stats.range, distance);

/**
 * A pull's strikes against its enemy, when, how much of a shot, its first pellet's number, and when
 * its shot was fired, where it went off later.
 */
export type Pull = {
  readonly strikes: readonly Strike[];
  readonly at: number;
  readonly weight: number;
  readonly firstPellet?: number;
  readonly firedAt?: number;
  /** A beam's ramp as it fired. */
  readonly ramp?: number;
  readonly enemy: number;
  /** The module whose explosion of a dead enemy it is (ABA-640). Absent: the weapon's own. */
  readonly source?: Source;
};

export type Handled = { readonly state: Fighting; readonly next: readonly TimelineEvent[] };

/** A delayed explosion's hits, each with when its shot was fired (ABA-412). */
const fired = (pulled: Pulled, firedAt?: number): Pulled =>
  firedAt === undefined
    ? pulled
    : {
        ...pulled,
        hits: pulled.hits.map((hit) => ({
          ...hit,
          hit: { ...hit.hit, trace: { ...hit.hit.trace, firedAt } },
        })),
      };

/** A dead enemy's explosion's hits, each with the module that made it; its extra hits have their own. */
const madeBy = (pulled: Pulled, source?: Source): Pulled =>
  source === undefined
    ? pulled
    : {
        ...pulled,
        hits: pulled.hits.map((hit) => {
          const { trace } = hit.hit;
          const extraBase = { kept: [], flat: hit.built.composition.moddedBase.value, share: 1 };
          const made = { ...trace, extraOf: source, extraBase };
          return trace.extraOf === undefined ? { ...hit, hit: { ...hit.hit, trace: made } } : hit;
        }),
      };

const shotOf = ({ firstPellet, ramp }: Pull) => ({
  ...(firstPellet === undefined ? {} : { firstPellet }),
  ...(ramp === undefined ? {} : { ramp }),
});

/** A pull's strikes landing on its enemy as it is then. */
export const pulledOn = (
  context: Context,
  { state, next }: Handled,
  pull: Pull & Quiet,
): Handled => {
  const { strikes, at, firedAt, enemy, isQuiet = false } = pull;
  const before = { ...foeNow(state, enemy).enemy, at };
  const shot = { strikes, weight: pull.weight, ...shotOf(pull) };
  const struck = pullTrigger(before, shot, foeOf(context, enemy).fight);
  const pulled = madeBy(fired(struck, firedAt), pull.source);
  const after = landed(context, state, { before, pulled, at, enemy, isQuiet });
  return { state: after.state, next: [...next, ...after.next] };
};

export type Quiet = { readonly isQuiet?: boolean };
