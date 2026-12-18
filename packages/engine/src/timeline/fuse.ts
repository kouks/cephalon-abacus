import { attackerSide } from '@/resolve/dot/tick';
import type { Target } from '@/resolve/target';
import type { TickTrace } from '@/trace/hitTrace';

import type { EnemyState } from './enemyState';
import { landTick } from './landTick';
import { detonationExtras } from './detonationExtras';
import type { Fight, PelletHit } from './pellet';
import type { Stack, StackDot } from './statuses';
import type { Ticking } from './ticking';

/** A stack of a status that goes off, as Blast's do, going off as it ends (BIBLE §8). */
export type FuseEnd = {
  readonly kind: 'fuseEnd';
  readonly at: number;
  readonly status: string;
  /** Which stack: the one that carries this seed, if it is still on the enemy. */
  readonly dot: StackDot;
};

type Fused = Stack & { readonly dot: StackDot };

/**
 * Stacks of a status that went off together, at their most or as their enemy died: they burst on the
 * enemies around it (BIBLE §8, §18).
 */
export type Burst = { readonly status: string; readonly stacks: readonly Fused[] };

type Landed = {
  readonly state: EnemyState;
  readonly ticks: readonly TickTrace[];
  /** The extra hits the detonations set off (Xata's Whisper). */
  readonly hits: readonly PelletHit[];
};

/** Seconds within which two moments are one, and stacks within which two counts are one. */
const MOMENT = 1e-9;

const fuseOf = ({ dot }: Fused, status: string) => dot.built.dots.get(status)?.fuse;

const fusedOf = (state: EnemyState, status: string): readonly Fused[] =>
  (state.statuses.get(status) ?? []).filter(
    (stack): stack is Fused =>
      stack.dot !== undefined && fuseOf(stack as Fused, status) !== undefined,
  );

/** What a stack deals once as it goes off: its seed, its bonuses, and how much of one it is. */
const tickingOf = (stack: Fused, status: string, target: Target): readonly Ticking[] => {
  const { built, seed } = stack.dot;
  const dot = built.dots.get(status);
  if (dot === undefined) return [];
  const { procTotals, assumptions } = built;
  const attacker = attackerSide(dot, seed, { procTotals, assumptions, target });
  const stacks = [{ share: stack.amount, seed }];
  return [{ dot, built, seed, share: stack.amount, stacks, attacker, later: [] }];
};

/** These stacks going off: they leave the enemy, then each lands on it as a hit of its own. */
type Going = { readonly gone: readonly Fused[]; readonly status: string };

const goOff = (state: EnemyState, { gone, status }: Going, fight: Fight): Landed => {
  const left = (state.statuses.get(status) ?? []).filter((stack) => !gone.includes(stack as Fused));
  const without = { ...state, statuses: new Map([...state.statuses, [status, left]]) };
  return gone
    .flatMap((stack) => tickingOf(stack, status, fight.target))
    .reduce<Landed>(
      (sofar, ticking) => {
        const landed = landTick(sofar.state, ticking, fight);
        const extras = detonationExtras(landed.state, ticking, fight);
        const ticks = [...sofar.ticks, ...landed.ticks];
        return { state: extras.state, ticks, hits: [...sofar.hits, ...extras.hits] };
      },
      { state: without, ticks: [], hits: [] },
    );
};

/** The fuses a moment lights: one for each stack of a status that goes off that lands then. */
export const fusesLit = (state: EnemyState): readonly FuseEnd[] =>
  [...state.statuses.keys()].flatMap((status) =>
    fusedOf(state, status)
      .filter(({ dot }) => dot.since === state.at)
      .map(({ dot, endsAt }) => ({ kind: 'fuseEnd', at: Math.max(endsAt, state.at), status, dot })),
  );

/** A stack's fuse running out: it goes off if it is still on the enemy, and not if it went off early. */
export const onFuseEnd = (state: EnemyState, { status, dot }: FuseEnd, fight: Fight): Landed => {
  const stack = fusedOf(state, status).find((each) => each.dot === dot);
  return stack === undefined
    ? { state, ticks: [], hits: [] }
    : goOff(state, { gone: [stack], status }, fight);
};

type AtMost = Landed & { readonly bursts: readonly Burst[] };

const liveOf = (state: EnemyState, status: string) =>
  fusedOf(state, status).filter(({ endsAt }) => endsAt > state.at);

/**
 * The stacks of each status that goes off, all at once once they reach its most: Blast's 10 (the
 * wiki's Blast page). In expected value, once its stacks add up to that many. Each such goes off on
 * the enemy, and bursts on those around it.
 */
export const atTheirMost = (state: EnemyState, fight: Fight): AtMost =>
  [...state.statuses.keys()].reduce<AtMost>(
    (sofar, status) => {
      const live = liveOf(sofar.state, status);
      const [first] = live;
      const most = first === undefined ? undefined : fuseOf(first, status)?.goesOffAt;
      const stacks = live.reduce((sum, { amount }) => sum + amount, 0);
      if (most === undefined || stacks < most - MOMENT) return sofar;
      const off = goOff(sofar.state, { gone: live, status }, fight);
      const hits = [...sofar.hits, ...off.hits];
      const bursts = [...sofar.bursts, { status, stacks: live }];
      return { state: off.state, ticks: [...sofar.ticks, ...off.ticks], hits, bursts };
    },
    { state, ticks: [], hits: [], bursts: [] },
  );

/** The stacks of each status that goes off still on an enemy: what bursts as it dies (the wiki's Blast page). */
export const burstsOf = (state: EnemyState): readonly Burst[] =>
  [...state.statuses.keys()].flatMap((status) => {
    const stacks = liveOf(state, status);
    return stacks.length === 0 ? [] : [{ status, stacks }];
  });
