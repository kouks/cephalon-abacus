import { must } from '@abacus/data/assert';
import type { Trigger } from '@abacus/data/schema/condition';

import type { Stacks } from '@/build/contributions';
import type { Conditional } from '@/build/types';
import type { Roller } from '@/resolve/roller';

import type { StatusRule, Statuses } from './statuses';
import { addStack, NO_STATUSES, stacksAt } from './statuses';

/**
 * Triggers that are what the player does all fight, or that a fight with one weapon at one enemy
 * never meets: they stay as the scenario sets them.
 */
const HELD: ReadonlySet<Trigger> = new Set([
  'whileAiming',
  'whileFirstInMagazine',
  'whileLastInMagazine',
  'incarnonFormActive',
  'onDamaged',
  'onMeleeKill',
  'onTennokaiKill',
  'onPrimaryKill',
  'onCompanionHit',
  'onWallLatch',
  'onFinisherKill',
  'onRoll',
  'onAbilityCast',
  'onOwnShieldBreak',
  'onWeaponSwap',
  'whileOvershields',
  'whileEnergyAt90',
  'whileBuffingAllies',
  'whileInvisible',
  'whileLifted',
  'whileOpenToMercy',
  'whileThroughShields',
  'whileOutsideField',
]);

/** How many times each trigger was met at a moment: a share in expected value. */
export type Met = ReadonlyMap<Trigger, number>;

type Earning = Conditional & { readonly stacking: NonNullable<Conditional['stacking']> };

/** A conditional as a fight has it: one whose held trigger the fight meets, casts at a rate (ABA-341). */
export type InFight = Conditional & { readonly earnsInFight?: true };

/**
 * A conditional that earns and loses stacks in a fight: one with stacks, on something that happens,
 * that the fight meets though it holds it otherwise, or that a shot spends (Secondary Surge's).
 */
export const isEarning = (conditional: InFight): conditional is Earning =>
  conditional.stacking !== undefined &&
  (conditional.earnsInFight === true ||
    !HELD.has(conditional.trigger) ||
    conditional.stacking.decay === 'spent');

/**
 * Its stacks join as statuses' do (BIBLE §13): with `decay: 'one'` each has its own timer and the
 * oldest goes past the most; with any other, a new one renews them all.
 */
const ruleOf = ({ stacking: { decay, max } }: Earning): StatusRule => ({
  stacking: decay === 'one' ? { kind: 'capped', most: max } : { kind: 'merged' },
  cap: max,
});

type Gained = { readonly at: number; readonly amount: number };

/**
 * With `decay: 'stepped'` one stack goes each time their timer runs out, and it starts again (the
 * Galvanized pages, T-75): in expected value whole stacks first, the share last.
 */
const steppedDown = (switches: Statuses, key: string, at: number): Statuses => {
  const total = stacksAt(switches, key, at);
  const step = must(switches.get(key)?.[0], `No stacks of "${key}"`).endsAt - at;
  const stacks = Array.from({ length: Math.ceil(total) }, (_, each) => ({
    amount: Math.min(total - each, 1),
    duration: step,
    endsAt: at + (each + 1) * step,
    landed: { at },
  }));
  return new Map([...switches, [key, stacks]]);
};

const withStacks = (switches: Statuses, conditional: Earning, { at, amount }: Gained) => {
  const { key, stacking } = conditional;
  const added = addStack(
    switches,
    { status: key, at, amount, duration: stacking.duration ?? Number.POSITIVE_INFINITY },
    ruleOf(conditional),
  );
  return stacking.decay === 'stepped' ? steppedDown(added, key, at) : added;
};

/** A fight's switches as it starts: each with the stacks its switch sets, for their whole duration. */
export const switchesStart = (conditionals: readonly Conditional[]): Statuses =>
  conditionals
    .filter(isEarning)
    .filter(({ stacks }) => stacks > 0)
    .reduce(
      (switches, each) => withStacks(switches, each, { at: 0, amount: each.stacks }),
      NO_STATUSES,
    );

/** Each conditional's stacks at a time: those that earn them as they are then, the rest as set. */
export const stacksNow = (
  conditionals: readonly Conditional[],
  switches: Statuses,
  at: number,
): Stacks =>
  new Map(
    conditionals.map((each) => [
      each.key,
      isEarning(each) ? stacksAt(switches, each.key, at) : each.stacks,
    ]),
  );

/** How many of the times a trigger was met give stacks: each as likely as its chance. */
const givingOf = (times: number, chance: number | undefined, roller: Roller) =>
  chance === undefined
    ? times
    : (roller
        .pick(
          new Map([
            [true, chance],
            [false, 1 - chance],
          ]),
          times,
        )
        .get(true) ?? 0);

type Meeting = { readonly met: Met; readonly at: number; readonly roller: Roller };

/** The switches once triggers were met at a moment: each time, `perTrigger` more stacks. */
export const earned = (
  conditionals: readonly Conditional[],
  switches: Statuses,
  { met, at, roller }: Meeting,
): Statuses =>
  conditionals.filter(isEarning).reduce((sofar, each) => {
    const { chance, perTrigger } = each.stacking;
    const times = givingOf(met.get(each.trigger) ?? 0, chance, roller);
    const amount = times * perTrigger;
    return times > 0 ? withStacks(sofar, each, { at, amount }) : sofar;
  }, switches);
