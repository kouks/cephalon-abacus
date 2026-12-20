import type { Attack } from '@abacus/data/schema/attack';
import type { ConditionalState } from '@abacus/data/schema/conditionals';
import type { Condition, Trigger } from '@abacus/data/schema/condition';
import type { Convert } from '@abacus/data/schema/convert';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { DeathExplosion } from '@abacus/data/schema/deathExplosion';
import type { Effect, Expr, Op, SpawnInstance, Variable } from '@abacus/data/schema/effect';
import type { Refill } from '@abacus/data/schema/refill';
import type { ProcHooks } from '@/hooks/procHooks';

import type { Warning } from './warnings';

/** A status an attack, or a module, inflicts on every hit (BIBLE §8). */
export type ForcedProc = NonNullable<Attack['forcedProcs']>[number];

/** Where an effect comes from: a module, or the weapon itself. */
export type Source = { readonly id: string; readonly name: string };

/** Stacks a hit's procs made a module inflict: a share in expected value. */
export type Inflicted = {
  readonly status: string;
  readonly count: number;
  readonly source: Source;
  /** Metres around the enemy within which every other enemy gets them too (BIBLE §18). */
  readonly reach?: number;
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
  /** A bonus to base damage that melee weapons alone get, which a `universalDamage` attack doesn't. */
  readonly meleeOnly?: true;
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
  /** Its stacks start at none whatever `all` says: a fight builds them (ABA-412), or it is an evolution's (ABA-484). */
  readonly startsEmpty?: boolean;
};

/** A switch as a hit met it: the stacks it was at (BIBLE §13). */
export type Switched = Omit<Conditional, 'key' | 'state' | 'stacking'>;

export type { Warning };

/** An extra hit a module gives each hit (BIBLE §13), its share at the module's rank. */
export type CollectedSpawn = Omit<SpawnInstance, 'damageType'> & {
  /** A picked element is filled in: "weapon" copies the hit's own types, "proc" each status's. */
  readonly damageType: DamageType | 'weapon' | 'proc';
  readonly source: Source;
};

/** Damage a module turns into an element, the element known (BIBLE §6, ABA-544). */
export type Conversion = Omit<Convert, 'to'> & {
  readonly to: DamageType;
  readonly source: Source;
  /** The conditional that has to be on, by its key: an Incarnon form's (ABA-485). Absent: none. */
  readonly during?: string;
};

/** Rounds a module puts back in the magazine on a trigger (BIBLE §14, ABA-559). */
export type CollectedRefill = Refill & { readonly source: Source };

/** What the enemies the weapon kills explode with, at its module's rank (BIBLE §18, ABA-640). */
export type CollectedExplosion = DeathExplosion &
  Pick<Attack, 'repeats'> & { readonly source: Source };

/** A buff module that gives the weapon something. `untilReload`: until its first reload, as Resupply. */
export type Buff = Source & { readonly untilReload?: true };

/** Everything a build's modules bring, before stacks, filters and sums. */
export type Collected = {
  readonly effects: readonly CollectedEffect[];
  readonly spawns: readonly CollectedSpawn[];
  /** Status stacks modules inflict on a weapon's procs (BIBLE §13). */
  readonly inflicts: readonly Inflict[];
  /** Statuses modules force on every hit they reach, beside its own (BIBLE §8, ABA-545). */
  readonly forcedProcs: readonly ForcedProc[];
  /** Damage modules turn into an element on the attacks they reach (BIBLE §6, ABA-544). */
  readonly converts: readonly Conversion[];
  /** The modules the player can cast in place of a reload (ABA-388, ABA-543). */
  readonly reloadCasters: readonly Source[];
  readonly refills: readonly CollectedRefill[];
  readonly deathExplosions: readonly CollectedExplosion[];
  /** The buffs on it, which a fight holds where they have no conditional (ABA-427). */
  readonly buffs: readonly Buff[];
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
