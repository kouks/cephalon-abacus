import type { ConditionalState } from '@abacus/data/schema/conditionals';
import type { Condition, Trigger } from '@abacus/data/schema/condition';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import type { Effect, Expr, Op, SpawnInstance, Variable } from '@abacus/data/schema/effect';
import type { ProcHooks } from '@/hooks/procHooks';

import type { EnemyLeftOut, LeftOut } from './leftOut';

/** Where an effect comes from: a module, or the weapon itself. */
export type Source = { readonly id: string; readonly name: string };

/** Stacks a hit's procs made a module inflict: a share in expected value. */
export type Inflicted = {
  readonly status: string;
  readonly count: number;
  readonly source: Source;
};

/** Stacks a module inflicts for each proc of `onProc` the weapon inflicts, at its rank (BIBLE §13). */
export type Inflict = Inflicted & { readonly onProc: string };

/** An effect of the build, scaled by rank. Stacks and the other variables still multiply it. */
export type CollectedEffect = Omit<Effect, 'value'> & {
  readonly source: Source;
  readonly value: number;
  readonly times: readonly Variable[];
  /** How the variables but `stack` come to what it is times (BIBLE §13). Absent: as they are. */
  readonly shape?: Pick<Expr, 'power' | 'over' | 'per' | 'max'>;
  /** The caster's strength, where the shape takes it with the variables. Absent: in the value. */
  readonly strength?: number;
};

/** One switch: the effects of one source on one trigger. */
export type Conditional = {
  readonly key: string;
  readonly source: Source;
  readonly trigger: Trigger;
  readonly state: ConditionalState;
  readonly maxStacks: number;
  /** The stacks it starts with. */
  readonly stacks: number;
  /** How it earns and loses stacks in a fight. Absent: it stays as set. */
  readonly stacking?: NonNullable<Condition['stacks']>;
};

/** A switch as a hit met it: the stacks it was at (BIBLE §13). */
export type Switched = Pick<Conditional, 'source' | 'trigger' | 'stacks' | 'maxStacks'>;

/** Something about the build that doesn't work as written. The result is still usable. */
export type Warning =
  | { readonly code: 'unknownModule'; readonly moduleId: string }
  | { readonly code: 'duplicateModule'; readonly moduleId: string }
  /** A module that adds the element the build picks, with none picked (Resupply). */
  | { readonly code: 'noElementChosen'; readonly moduleId: string }
  | { readonly code: 'exclusiveGroup'; readonly moduleId: string; readonly keptId: string }
  | {
      readonly code: 'rankAboveMax';
      readonly moduleId: string;
      readonly rank: number;
      readonly max: number;
    }
  | {
      readonly code: 'lockedBucket';
      readonly sourceId: string;
      readonly bucket: string;
      readonly lockedBy: string;
    }
  | {
      readonly code: 'stacksAboveMax';
      readonly sourceId: string;
      readonly trigger: Trigger;
      readonly stacks: number;
      readonly max: number;
    }
  | { readonly code: 'unusedOverride'; readonly sourceId: string; readonly trigger: Trigger }
  | { readonly code: 'unusedElement'; readonly sourceId: string }
  | { readonly code: 'noProgenitor'; readonly weaponId: string }
  | { readonly code: 'unknownAttack'; readonly attackId: string }
  /** A rotation asked of a firing mode that can't swing into a heavy attack (BIBLE §12). */
  | { readonly code: 'noRotation'; readonly attackId: string }
  | { readonly code: 'unknownStance'; readonly stanceId: string }
  /** A zoom level the weapon doesn't have: the hits are as from the hip (ABA-55). */
  | { readonly code: 'unknownZoom'; readonly zoom: number }
  /** A hook the weapon or a module names that the registry lacks (BIBLE §14). */
  | { readonly code: 'unknownHook'; readonly hookId: string }
  | { readonly code: 'otherClassStance'; readonly stanceId: string; readonly stanceClass: string }
  | { readonly code: 'noStanceCombo'; readonly stanceId: string; readonly combo: string }
  | { readonly code: 'untimedCombo'; readonly stanceId: string; readonly combo: string }
  | { readonly code: 'approximateComboTime'; readonly stanceId: string; readonly combo: string }
  | { readonly code: 'unknownPart'; readonly part: string }
  | { readonly code: 'unknownStatus'; readonly status: string }
  /** DoT stacks the scenario put on the enemy of a status whose stacks tick on their own: no pulse. */
  | { readonly code: 'ticksAlone'; readonly status: string }
  | {
      readonly code: 'statusAboveMost';
      readonly status: string;
      readonly stacks: number;
      /** The most the enemy takes: the status's own, or the enemy's cap. */
      readonly most: number;
    }
  | {
      readonly code: 'outOfRange';
      readonly attackId: string;
      readonly range: number;
      readonly distance: number;
    }
  | {
      readonly code: 'missesTarget';
      readonly attackId: string;
      readonly missBy: number;
      /** The widest explosion of the shot, or 0. */
      readonly radius: number;
    }
  | { readonly code: 'missingLayer'; readonly layer: Layer }
  | { readonly code: 'leftOut'; readonly attackId: string; readonly what: LeftOut }
  | { readonly code: 'enemyLeftOut'; readonly enemyId: string; readonly what: EnemyLeftOut };

/** An extra hit a module gives each hit (BIBLE §13), its share at the module's rank. */
export type CollectedSpawn = Omit<SpawnInstance, 'damageType'> & {
  /** A picked element is filled in: "weapon" copies the hit's own types, "proc" each status's. */
  readonly damageType: DamageType | 'weapon' | 'proc';
  readonly source: Source;
};

/** Everything a build's modules bring, before stacks, filters and sums. */
export type Collected = {
  readonly effects: readonly CollectedEffect[];
  readonly spawns: readonly CollectedSpawn[];
  /** Status stacks modules inflict on a weapon's procs (BIBLE §13). */
  readonly inflicts: readonly Inflict[];
  /** The hooks its modules or weapon name that add procs (BIBLE §14). Absent: none. */
  readonly procHooks?: ProcHooks;
  readonly conditionals: readonly Conditional[];
  readonly warnings: readonly Warning[];
};

/** What one effect adds to its bucket: "Serration: +165% damage.base". */
export type Contribution = {
  readonly source: Source;
  readonly bucket: string;
  readonly op: Op;
  readonly value: number;
  /** For a conditional: how it was switched, and the stacks it counted with. */
  readonly conditional?: Readonly<{ trigger: Trigger; stacks: number; maxStacks: number }>;
  /** What a value that scales read, and how much: Melee Careen's 10 Cold stacks (ABA-340). */
  readonly read?: { readonly what: Variable; readonly amount: number };
};
