import { mergesMultishot } from '@/resolve/merged';
import type { TickTrace } from '@/trace/hitTrace';

import { afterBreaks } from './breakProcs';
import type { Broken } from './broken';
import { bothBroken, NOTHING_BROKEN } from './broken';
import type { EnemyState } from './enemyState';
import { atTheirMost, type Burst } from './fuse';
import { collapsedAfter } from './collapse';
import type { Fight, PelletHit } from './pellet';
import type { Strike } from './strikes';
import { strikePellet } from './pellet';

/**
 * The pellets a strike fires: whole ones, and in expected value a share of one more. Each is as much
 * of a pellet as the shot is of a shot.
 */
const pelletsOf = ({ built }: Strike, weight: number, { roller }: Fight): readonly number[] => {
  const count = mergesMultishot(built.attack) ? 1 : roller.count(built.stats.multishot.value);
  const whole = Math.floor(count);
  const shares = [
    ...Array.from({ length: whole }, () => 1),
    ...(count > whole ? [count - whole] : []),
  ];
  return shares.map((share) => share * weight);
};

/** The strikes of one shot, and how much of a shot it is: 1, or the share of the last of a magazine. */
export type Shot = {
  readonly strikes: readonly Strike[];
  readonly weight: number;
  /** How far a beam has ramped up. Absent: all the way, or no beam. */
  readonly ramp?: number;
  /** Its first pellet's number: a delayed explosion's come after its shot's. Absent: 0. */
  readonly firstPellet?: number;
};

export type Pulled = {
  readonly state: EnemyState;
  readonly hits: readonly PelletHit[];
  /** The hits the breaks it made gave, Magnetic's (T-49), traced as ticks are. */
  readonly ticks: readonly TickTrace[];
  /** The number the next pellet would have. */
  readonly pellets: number;
  /** The stacks that went off at their most, to burst on the enemies around (BIBLE §18). */
  readonly bursts: readonly Burst[];
};

type Pulling = Pulled & { readonly broken: Broken };

/** The statuses every pellet meets, unless each meets the procs of those before it (T-50). */
const seenOf = (state: EnemyState, { strikes }: Shot) =>
  strikes[0]?.built.assumptions.pelletsSeeEarlierProcs === false ? state.statuses : undefined;

/**
 * One trigger pull: each strike's pellets one at a time, against what the ones before them left, in
 * order: a direct hit, then its explosion (BIBLE §3, §5). Each meets the procs of those before it,
 * unless `pelletsSeeEarlierProcs` is off: then all of them, explosions too, meet the statuses from
 * before the pull, and their procs go on as they land, for the next pull. A status's stacks that go
 * off, as Blast's, go off all at once as soon as a pellet brings them to their most. Last, what its hits
 * collapse of the statuses on the enemy, their own procs among them (Harmony's heavy attacks).
 */
export const pullTrigger = (state: EnemyState, shot: Shot, fight: Fight): Pulled => {
  const { strikes, weight } = shot;
  const seen = seenOf(state, shot);
  const pulled = strikes.reduce<Pulling>(
    (sofar, strike) =>
      pelletsOf(strike, weight, fight).reduce<Pulling>((before, share) => {
        const pellet = { index: before.pellets, weight: share };
        const next = strikePellet(before.state, strike, { pellet, fight, seen, ramp: shot.ramp });
        const off = atTheirMost(next.state, fight);
        return {
          state: off.state,
          hits: [...before.hits, ...next.hits, ...off.hits],
          ticks: [...before.ticks, ...off.ticks],
          pellets: before.pellets + 1,
          broken: bothBroken(before.broken, next.broken),
          bursts: [...before.bursts, ...off.bursts],
        };
      }, sofar),
    {
      state,
      hits: [],
      ticks: [],
      pellets: shot.firstPellet ?? 0,
      broken: NOTHING_BROKEN,
      bursts: [],
    },
  );
  const [first] = strikes;
  const after =
    first === undefined
      ? { state: pulled.state, ticks: [] }
      : afterBreaks(pulled.state, pulled.broken, { built: first.built, fight });
  const { hits, pellets, bursts } = pulled;
  const last = collapsedAfter(after.state, hits, fight);
  const ticks = [...pulled.ticks, ...after.ticks, ...last.ticks];
  return { state: last.state, hits, ticks, pellets, bursts };
};
