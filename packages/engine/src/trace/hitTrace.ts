import type { DamageType } from '@abacus/data/schema/damageType';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import type { Proc } from '@abacus/data/schema/status';

import type { Contribution, Inflicted, Source, Switched } from '@/build/types';
import type { Patched } from '@/hooks/patchAttack';

/** The direct-damage chain's links (BIBLE §3), a DoT tick's (§8) and burst DPS's (§15); a final multiplier has its own. */
export type FactorName =
  | 'base'
  | 'share'
  | 'faction'
  | `final.${string}`
  | 'crit'
  | 'attrition'
  | 'bodyPart'
  | 'range'
  | 'falloff'
  | 'ramp'
  | 'multishot'
  | 'combo'
  | 'sniperCombo'
  | 'stance'
  | 'landing'
  | 'radialFalloff'
  | 'vulnerability'
  | 'layer'
  | 'armor'
  | 'amplifier'
  | 'overguard'
  | 'reduction'
  | 'least'
  | 'gate'
  | 'attenuation'
  | 'adaptation'
  | 'hitCap'
  | 'seed'
  | 'onBreak'
  | 'coefficient'
  | 'element'
  | 'headshot'
  | 'statusDamage'
  | 'extraHits'
  | 'fireRate';

/** One multiplier of a hit, or of burst DPS. */
export type Factor = {
  readonly name: FactorName;
  /** The damage type it is for. Absent: all of them. */
  readonly type?: DamageType;
  readonly value: number;
  /** The bonuses that made it. */
  readonly effects: readonly Contribution[];
};

/** What one hit did, and every factor that made it (BIBLE §15). */
export type HitTrace = {
  /** Simulated seconds. */
  readonly t: number;
  /** A delayed explosion's: when the shot that set it off fired (ABA-412). Absent: at `t`. */
  readonly firedAt?: number;
  readonly pellet: number;
  /** In the order of the chain. A type's damage is the product of the factors for it. */
  readonly factors: readonly Factor[];
  readonly perType: ReadonlyMap<DamageType, number>;
  /** The crit tier a drawn hit is of, 0 for white (BIBLE §7). Absent in expected value, a mix of them. */
  readonly critTier?: number;
  /**
   * How much of a hit landed, where less than all of one: in expected value, the last pellet of a
   * fractional multishot, or a branch of the shield gate (BIBLE §9). Absent: all of it.
   */
  readonly share?: number;
  readonly layer: Layer;
  /** The armor on the enemy's health, after strips. Absent on the neutral dummy. */
  readonly armor?: number;
  /** The statuses the hit inflicts: shares in expected value. */
  readonly procs: readonly Proc[];
  /** The DoT procs among them, once for each crit tier the hit can be of. */
  readonly dots: readonly DotTrace[];
  /** Status stacks modules inflicted on its procs (BIBLE §13). Absent: none. */
  readonly inflicted?: readonly Inflicted[];
  /** The hooks that changed its attack or procs, and the fields they changed (BIBLE §14). Absent: none. */
  readonly hooks?: readonly Patched[];
  /** An extra hit's: the module that made it from the pellet's hit, and that hit's parts (§13). */
  readonly extraOf?: Source;
  readonly extraBase?: Readonly<{ kept: readonly Factor[]; flat?: number; share: number }>;
  /** The combo multiplier a melee weapon's hit is at (BIBLE §12). */
  readonly combo?: number;
  /** Each of the build's switches and the stacks it was at (BIBLE §13). Absent: the build has none. */
  readonly switches?: readonly Switched[];
  /**
   * How many status types the hit met, which Condition Overload counts (BIBLE §5): a sum of shares in
   * expected value. Absent: nothing in the build counts them.
   */
  readonly statusTypes?: number;
  /** The part it landed on, and what it had left before it where it has health of its own (BIBLE §11). */
  readonly part?: { readonly id: string; readonly health?: number };
  /** An Incarnon weapon's gauge after the shot, out of a gun's `full`, whether in its form, and until when (BIBLE §14, ABA-478). */
  readonly incarnon?: Readonly<{ charge: number; isForm: boolean; until?: number; full?: number }>;
};

/** One crit tier of a DoT proc a hit inflicts: its seed, its tick, and when it ticks (BIBLE §8). */
export type DotTrace = {
  readonly status: string;
  /**
   * How much of a proc it is: a share in expected value. With hitProcsTickAsOne, how likely the one
   * stack all the hit's procs of a status that ticks alone make is of the procs its seed sums (T-77).
   */
  readonly count: number;
  readonly tier: number;
  /** What else multiplies the hit's tier: Attrition's ×21 (absent: 1). */
  readonly boost?: number;
  /** An extra hit's proc (Primary Debilitate's): the faction its seed counts once more (T-110). */
  readonly extraFaction?: number;
  /** How likely the hit is to be of the tier. */
  readonly chance: number;
  readonly seed: number;
  /** The seed's parts: the hit's factors it kept, × its tier's multiplier, × its procs (ABA-340). */
  readonly made: Readonly<{ kept: readonly Factor[]; tier: number; procs: number }>;
  /** In the order of the tick formula. A tick is their product. */
  readonly factors: readonly Factor[];
  /** One tick, not rounded. */
  readonly damage: number;
  /** The seconds after the hit that it ticks. */
  readonly times: readonly number[];
};

/** A stack a tick is of: how much of one, and its seed. */
export type TickStack = { readonly share: number; readonly seed: number };

/**
 * One tick in a fight over time, on the enemy as it was then (BIBLE §8, §9): of one DoT proc, or of
 * every stack of a status whose stacks tick together on the enemy's pulse (T-51). A status's hit when
 * a layer breaks, Magnetic's (T-49), is traced as one too, with no stacks: its seed is the hit.
 */
export type TickTrace = {
  /** Simulated seconds. */
  readonly t: number;
  readonly status: string;
  /** How much of a tick it is: in expected value, how likely it is to happen. */
  readonly share: number;
  /** The seed it ticks with: its stacks' together, when it happens. */
  readonly seed: number;
  readonly stacks: readonly TickStack[];
  /** In the order of the tick formula, on the layer it met. A tick is their product. */
  readonly factors: readonly Factor[];
  /** The tick when it happens, not rounded. */
  readonly damage: number;
  readonly layer: Layer;
};
