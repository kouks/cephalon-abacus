import type { Trigger } from '@abacus/data/schema/condition';
import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { Conditional, Source } from '@/build/types';
import type { Fought } from '@/timeline/fight';
import type { Kept, LeftAt, Window } from '@/timeline/record';
import type { Statuses } from '@/timeline/statuses';

import { comboSteps } from './comboSteps';
import { type DamageSteps, dealtOf } from './dealt';
import { eventsOf, type FightEvent } from './fightEvents';
import { type Earned, earnedOf, type StackLife, stackLivesOf } from './stackLives';

/** A value from a time on, until the next step: in expected value, an expected one. */
export type Step = { readonly t: number; readonly value: number };

/** What changed over one fight, each from the time it did (BIBLE §9, ABA-184). */
export type Timeline = {
  /** Each status's stacks on the enemy, by its id: shares in expected value. */
  readonly statuses: readonly { readonly status: string; readonly steps: readonly Step[] }[];
  /** Each switch that earns stacks, what earns them, its most, and its stacks. */
  readonly switches: readonly {
    readonly key: string;
    readonly source: Source;
    readonly trigger: Trigger;
    readonly most: number;
    readonly steps: readonly Step[];
  }[];
  /** Each time a switch earned stacks, or renewed them at the same count (ABA-264). */
  readonly earned: readonly Earned[];
  /** Each stack of a status on the enemy, from when it landed until it ended (ABA-264). */
  readonly stacks: readonly StackLife[];
  /** What each layer had left. */
  readonly layers: Readonly<Record<Layer, readonly Step[]>>;
  /**
   * A melee weapon's combo counter, in hits: expected ones in expected value (ABA-375). Absent: no
   * counter. The multiplier is `comboMultiplierAt` of it.
   */
  readonly combo?: readonly Step[];
  /**
   * 1 while a Tennokai opportunity is up, until it runs out or a heavy attack takes it, else 0
   * (ABA-430). Absent: the fight plays none, as it does only with a heavy attack to take one.
   */
  readonly tennokai?: readonly Step[];
  /** A gun's magazine, in rounds, as its counter shows them (ABA-549). Absent: none to show. */
  readonly magazine?: readonly Step[];
  readonly events: readonly FightEvent[];
  /** What each step of the fight dealt, by crit tier, damage type and status. */
  readonly dealt: DamageSteps;
};

/** Adds a step where the value changed. Times only grow, as zero-long stretches are skipped. */
const stepped = (steps: Step[], t: number, value: number) => {
  if (steps.at(-1)?.value !== value) steps.push({ t, value });
};

type Reading = {
  readonly read: (each: Kept) => Statuses;
  readonly key: string;
  readonly lasted: number;
};

/**
 * One status's or switch's stacks: at the start of each stretch, and each time a stack ends in it,
 * as no event marks that.
 */
const stacksSteps = (kept: readonly Kept[], { read, key, lasted }: Reading) => {
  const steps: Step[] = [];
  kept.forEach((each, index) => {
    const until = Math.min(kept[index + 1]?.at ?? lasted, lasted);
    if (until <= each.at) return;
    const stacks = read(each).get(key) ?? [];
    const ends = stacks.map(({ endsAt }) => endsAt).filter((end) => end > each.at && end < until);
    for (const t of [each.at, ...new Set(ends)].sort((one, other) => one - other)) {
      const live = stacks.filter(({ endsAt }) => endsAt > t);
      stepped(
        steps,
        t,
        live.reduce((sum, { amount }) => sum + amount, 0),
      );
    }
  });
  return steps;
};

const keysOf = (kept: readonly Kept[], read: (each: Kept) => Statuses) => [
  ...new Set(kept.flatMap((each) => [...read(each).keys()])),
];

const windowSteps = (windows: readonly Window[], lasted: number) => {
  const steps: Step[] = [{ t: 0, value: 0 }];
  for (const { at, until } of windows.filter((each) => each.at < lasted)) {
    stepped(steps, at, 1);
    if (until < lasted) stepped(steps, until, 0);
  }
  return steps;
};

const layerSteps = (layers: readonly LeftAt[], layer: Layer) => {
  const steps: Step[] = [];
  for (const { at, left } of layers) stepped(steps, at, left[layer]);
  return steps;
};

const layersOf = (layers: readonly LeftAt[]) => ({
  overguard: layerSteps(layers, 'overguard'),
  shield: layerSteps(layers, 'shield'),
  health: layerSteps(layers, 'health'),
});

type Of = { readonly lasted: number; readonly conditionals: readonly Conditional[] };

/** What changed over a fight that lasted this long, with the build's conditionals. */
export const timelineOf = (fought: Fought, { lasted, conditionals }: Of): Timeline => {
  const { kept } = fought;
  const statuses = (each: Kept) => each.statuses;
  const switches = (each: Kept) => each.switches;
  const switchKeys = keysOf(kept, switches);
  return {
    statuses: keysOf(kept, statuses).map((status) => ({
      status,
      steps: stacksSteps(kept, { read: statuses, key: status, lasted }),
    })),
    switches: conditionals
      .filter(({ key }) => switchKeys.includes(key))
      .map(({ key, source, trigger, maxStacks }) => ({
        key,
        source,
        trigger,
        most: maxStacks,
        steps: stacksSteps(kept, { read: switches, key, lasted }),
      })),
    earned: earnedOf(kept, switchKeys),
    stacks: stackLivesOf(kept, lasted),
    layers: layersOf(fought.layers),
    ...(fought.combo === undefined ? {} : { combo: comboSteps(fought.combo, lasted) }),
    ...(fought.tennokai === undefined ? {} : { tennokai: windowSteps(fought.tennokai, lasted) }),
    ...(fought.magazine && {
      magazine: fought.magazine.map(({ at, rounds }) => ({ t: at, value: rounds })),
    }),
    events: eventsOf(fought, lasted),
    dealt: dealtOf(fought, lasted),
  };
};
