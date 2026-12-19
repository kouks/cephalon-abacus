import { factor } from '@/resolve/factors/factor';

import type { Context, Fighting } from './fighting';
import { foeOf } from './foes';
import { hitsBeyond } from './pierce';
import { type Handled, type Pull, onBody, pulledOn } from './reached';
import { splashed } from './splash';
import type { Strike } from './strikes';

type Nearest = { readonly from: number; readonly range: number; readonly past: readonly number[] };

/** The enemy alive nearest one, within some metres of it, of those not yet reached. */
const nearestTo = (context: Context, state: Fighting, { from, range, past }: Nearest) => {
  const centre = foeOf(context, from).place;
  const near = state.foes.flatMap(({ diedAt }, enemy) => {
    if (past.includes(enemy) || diedAt !== undefined) return [];
    const { x, y } = foeOf(context, enemy).place;
    const away = Math.hypot(x - centre.x, y - centre.y);
    return away <= range ? [{ enemy, away }] : [];
  });
  return near.sort((one, other) => one.away - other.away)[0]?.enemy;
};

type Jumping = {
  readonly from: number;
  readonly count: number;
  readonly range: number;
  /** Each from the one before, or all from the first. */
  readonly hops: boolean;
  /** Those it has reached already. */
  readonly past?: readonly number[];
};

/**
 * The enemies alive something jumps to from one, in order: each the nearest not yet reached within
 * its range of the one before, or of the first where it doesn't hop (BIBLE §18).
 */
export const jumpsOf = (context: Context, state: Fighting, jumping: Jumping): readonly number[] => {
  const { from, count, range, hops, past = [] } = jumping;
  return Array.from({ length: count }).reduce<readonly number[]>((reached) => {
    const last = hops ? (reached.at(-1) ?? from) : from;
    const next = nearestTo(context, state, {
      from: last,
      range,
      past: [from, ...past, ...reached],
    });
    return next === undefined ? reached : [...reached, next];
  }, []);
};

const chainOf = ({ strikes }: Pull) => strikes[0]?.built.attack.beam?.chain;

/** One set of chains, from an enemy the beam itself hit. */
const chainedFrom = (context: Context, handled: Handled, pull: Pull): Handled => {
  const chain = chainOf(pull);
  if (chain === undefined) return handled;
  const hops = chain.hops === true;
  const jumping = { from: pull.enemy, count: chain.targets, range: chain.range, hops };
  return jumpsOf(context, handled.state, jumping).reduce((sofar, enemy, index) => {
    const passed = factor('chain', hops ? chain.share ** (index + 1) : chain.share);
    const { fight } = foeOf(context, enemy);
    const strikes = pull.strikes.map((strike) => ({ ...onBody(strike, fight), passed }));
    return pulledOn(context, sofar, { ...pull, strikes, enemy });
  }, handled);
};

/**
 * A beam's chains past its target (BIBLE §18): the Amprex's 3 hops, each the nearest within 10 m of
 * the one before at half its damage, the Kuva Nukor's 2 within 9 m of the target at half the beam's
 * (their wiki pages). Each is a hit of its own on its body, with the chain's share as a factor.
 * Every enemy the beam itself hits, through the target or within its radius, starts a set of its
 * own, which "can deal damage to the first target, and vice versa" (the same pages, ABA-154).
 */
export const chained = (context: Context, handled: Handled, pull: Pull): Handled =>
  chainOf(pull) === undefined
    ? handled
    : [pull, ...hitsBeyond(context, handled, pull)].reduce(
        (sofar, hit) => chainedFrom(context, sofar, hit),
        handled,
      );

const bouncesOf = ({ built }: Strike) => built.stats.bounces?.value;

/** A throw and what goes off as it bounces, not its recall explosion: a heavy attack in flight. */
const onBounce = (strike: Strike) =>
  bouncesOf(strike) !== undefined || strike.built.attack.flags?.includes('bounce') === true;

/**
 * A throw bouncing on past its target (BIBLE §18): its bounces count every enemy it hits, the first
 * among them, as the wiki's Glaive page has the first bounce off the first enemy, so a glaive's 3 hit
 * its target and two more, and Volatile Quick Return's -4 its target alone. Each is the nearest
 * alive not yet hit within the throw's range of the one before, nor gone through (ABA-596), and takes
 * the throw as a hit of its own on its body, with its bounce explosion, which reaches the enemies
 * around it.
 */
export const bounced = (context: Context, handled: Handled, pull: Pull): Handled => {
  const throws = pull.strikes.filter((strike) => bouncesOf(strike) !== undefined);
  const [first] = throws;
  if (first === undefined) return handled;
  const count = Math.max(Math.round(bouncesOf(first) ?? 1), 1) - 1;
  const range = first.built.stats.range?.value ?? 0;
  const past = hitsBeyond(context, handled, pull).map(({ enemy }) => enemy);
  const jumping = { from: pull.enemy, count, range, hops: true, past };
  const bouncing = pull.strikes.filter(onBounce);
  return jumpsOf(context, handled.state, jumping).reduce((sofar, enemy) => {
    const { fight } = foeOf(context, enemy);
    const bounce = { ...pull, strikes: bouncing.map((strike) => onBody(strike, fight)), enemy };
    return splashed(context, pulledOn(context, sofar, bounce), bounce);
  }, handled);
};
