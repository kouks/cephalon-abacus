import type { Trigger } from '@abacus/data/schema/condition';
import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { Conditional, Source } from '@/build/types';
import type { Fought } from '@/timeline/fight';
import type { Kept, Window } from '@/timeline/record';

import { comboSteps } from './comboSteps';
import { type DamageSteps, dealtOf } from './dealt';
import { eventsOf, type FightEvent } from './fightEvents';
import type { GroupTimeline } from './groupTimeline';
import type { Held } from './held';
import { layersOf, type Step, stepped } from './steps';
import { type Earned, earnedOf, type StackLife, stackLivesOf, targetLivesOf } from './stackLives';
import { keysOf, stacksSteps, type StatusSteps, statusStepsOf } from './stackSteps';

export type { Step } from './steps';

/** What changed over one fight, each from the time it did (BIBLE §9, ABA-184). */
export type Timeline = {
  /** Each status's stacks on the enemy, by its id: shares in expected value. */
  readonly statuses: readonly StatusSteps[];
  /** Each switch that earns stacks, what earns them, its most, and its stacks. */
  readonly switches: readonly {
    readonly key: string;
    readonly source: Source;
    readonly trigger: Trigger;
    readonly most: number;
    readonly steps: readonly Step[];
  }[];
  /** What was on without earning stacks, all fight or until its step to none (ABA-427). */
  readonly held: readonly Held[];
  /** Each time a switch earned stacks, or renewed them at the same count (ABA-264). */
  readonly earned: readonly Earned[];
  /**
   * Each stack of a status on the enemy, from when it landed until it ended (ABA-264): on a group's
   * target, while it was the target (ABA-591).
   */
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
  /** A group fight's enemies and their kinds, and the group over time (BIBLE §18). Absent: one enemy. */
  readonly group?: GroupTimeline;
};

const windowSteps = (windows: readonly Window[], lasted: number) => {
  const steps: Step[] = [{ t: 0, value: 0 }];
  for (const { at, until } of windows.filter((each) => each.at < lasted)) {
    stepped(steps, at, 1);
    if (until < lasted) stepped(steps, until, 0);
  }
  return steps;
};

type Of = {
  readonly lasted: number;
  readonly conditionals: readonly Conditional[];
  readonly held: readonly Held[];
};

/** What changed over a fight that lasted this long, with the build's conditionals and what it held. */
export const timelineOf = (fought: Fought, { lasted, conditionals, held }: Of): Timeline => {
  const { kept } = fought;
  const switches = (each: Kept) => each.switches;
  const switchKeys = keysOf(kept, switches);
  return {
    statuses: statusStepsOf(kept, lasted),
    switches: conditionals
      .filter(({ key }) => switchKeys.includes(key))
      .map(({ key, source, trigger, maxStacks }) => ({
        key,
        source,
        trigger,
        most: maxStacks,
        steps: stacksSteps(kept, { read: switches, key, lasted }),
      })),
    held,
    earned: earnedOf(kept, switchKeys),
    stacks: fought.group ? targetLivesOf(fought.group, lasted) : stackLivesOf(kept, lasted),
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
