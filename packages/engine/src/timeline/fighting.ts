import type { Trigger } from '@abacus/data/schema/condition';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Stacks } from '@/build/contributions';
import type { Exploding } from '@/build/deathExplosions';
import type { CollectedRefill, Conditional, Source } from '@/build/types';
import type { Targeting } from '@/group/targeting';
import type { Roller } from '@/resolve/roller';

import type { BeamRamp } from './beam';
import type { ComboSetup } from './combo';
import type { ComboState } from './comboCount';
import type { Cycle } from './cycle';
import type { Placed } from './events';
import type { Explosion } from './explosion';
import type { Foe, FoeNow } from './foe';
import type { Marks } from './marks';
import type { Landed } from './onRecord';
import type { Strike } from './strikes';
import type { RotationSetup } from './rotationSetup';
import type { SniperSetup, SniperState } from './sniper';
import type { Statuses } from './statuses';
import type { Opportunity } from './tennokai';
import type { VolleySetup, VolleyState } from './volleySetup';
import type { CycleState } from './weaponCycle';

/**
 * A fight as it stands: each of its enemies, the one the weapon fires at, and where the weapon is in
 * its cycle (BIBLE §18).
 */
export type Fighting = {
  readonly foes: readonly FoeNow[];
  /** The enemy the weapon fires at, by its place among them. */
  readonly target: number;
  /** When the weapon can fire again, at its next target (BIBLE §18). Absent: it can. */
  readonly readyAt?: number;
  readonly cycle: CycleState;
  /** How far a beam had ramped up at its last shot. Absent: no beam, or none fired yet. */
  readonly beam?: BeamRamp;
  /** The weapon has reloaded, which clears some extra hits (Resupply). Absent: not yet. */
  readonly reloaded?: true;
  /** A melee weapon's combo counter (BIBLE §12). Absent: any other weapon. */
  readonly combo?: ComboState;
  /** A sniper rifle's shot combo counter, while aiming (BIBLE §4). Absent: none. */
  readonly sniper?: SniperState;
  /** What its last shot left out that the next ends or sets off (ABA-466). Absent: nothing. */
  readonly out?: readonly Placed<Explosion>[];
  /** A rotation's next attack is its heavy attack, or its Tennokai one. Absent: no rotation. */
  readonly heavyNext?: boolean | 'tennokai';
  /** A rotation's next heavy attack is its second, as they take turns (ABA-396). Absent: none. */
  readonly second?: boolean;
  /** Tennokai's next opportunity, and the one up (BIBLE §12). Absent: none yet, or not enabled. */
  readonly tennokai?: Opportunity;
  /** The stance combo's next swing, from 0. Absent: no stance. */
  readonly swing?: number;
  /** The stacks of the conditionals that earn them, by key (BIBLE §13). Absent: the build has none. */
  readonly switches?: Statuses;
  /** How many times each switch that resets has met its reset since it last did. Absent: none has. */
  readonly resets?: ReadonlyMap<string, number>;
  /** An Incarnon gauge in rounds, whether in the form, and when a melee form ends (BIBLE §14). */
  readonly incarnon?: {
    readonly charge: number;
    readonly isForm: boolean;
    readonly until?: number;
  };
} & VolleyState;

/** How the firing mode fires and what each shot strikes: at the stacks of the build's switches. */
export type Armed = Pick<
  Setup,
  'cycle' | 'strikes' | 'thrown' | 'combo' | 'sniper' | 'swings' | 'rotation' | 'hooked' | 'melee'
> &
  Pick<Setup, 'explosionsOf' | 'volley'>;

/** The build's conditionals, if some earn stacks, and the firing mode at each stack count (BIBLE §13). */
export type Switching = {
  readonly conditionals: readonly Conditional[];
  /** What puts rounds back in the magazine, and when (ABA-559). */
  readonly refills: readonly CollectedRefill[];
  readonly armedAt: (stacks: Stacks) => Armed;
  /** How much of a kill elsewhere is on a weak point: as much as the shots aim at one. */
  readonly weakPoint: number;
  /** What its kills are besides kills: melee kills, heavy attack kills (`killTriggersOf`). */
  readonly kills: readonly Trigger[];
  /** Seconds from one kill elsewhere to the next, at the scenario's kill rate. Absent: none. */
  readonly killEvery?: number;
  /** Seconds from one ability cast to the next, at the scenario's cast rate. Absent: none. */
  readonly castEvery?: number;
};

/**
 * An Incarnon form in a fight (BIBLE §14): what turns it on, and its firing mode, at the stacks of
 * the build's switches.
 */
export type IncarnonSetup = {
  readonly charge: NonNullable<Weapon['incarnon']>['charge'];
  readonly armedAt: (stacks: Stacks) => Armed;
};

/** One firing mode against a fight's enemies: how it fires, what each shot strikes, and the enemies. */
export type Setup = {
  readonly cycle: Cycle;
  readonly strikes: readonly Strike[];
  /** What each reload throws as it starts: the Catabolysts' grenade (ABA-459). Absent: nothing. */
  readonly thrown?: readonly Strike[];
  /** What an enemy it kills explodes with, by its max health (ABA-640). Absent: nothing. */
  readonly explosionsOf?: (maxHealth: number) => readonly Exploding[];
  /** A melee weapon's combo, and its strikes at each count. Absent: any other weapon. */
  readonly combo?: ComboSetup;
  /** A sniper rifle's shot combo, and its strikes at each count. Absent: none, or from the hip. */
  readonly sniper?: SniperSetup;
  /** A weapon with hooks: a shot's strikes at each shot since the reload (BIBLE §14). Absent: none. */
  readonly hooked?: (shot: number) => readonly Strike[];
  /**
   * A stance combo's swings in order, each a shot of its hits, in place of the firing mode's, with
   * whether a heavy attack starts it again (BIBLE §12). Absent: no stance.
   */
  readonly swings?: {
    readonly each: readonly ComboSetup[];
    /** Whether a heavy attack starts the combo again (T-68), asked only once one comes (ABA-287). */
    readonly restarts: () => boolean;
    /** Each swing's seconds before the next, at the weapon's attack speed. */
    readonly delays: readonly number[];
  };
  /** A melee weapon's range and follow-through, by which its swings reach others (BIBLE §18). */
  readonly melee?: NonNullable<Weapon['melee']>;
  /** A melee rotation: its swings are the firing mode's, until its heavy attack. Absent: none. */
  readonly rotation?: RotationSetup;
  /** Conditionals that earn stacks in a fight. Absent: the build has none. */
  readonly switching?: Switching;
  /** An Incarnon gun's form, which the scenario fires once its gauge is full. Absent: none. */
  readonly incarnon?: IncarnonSetup;
  /** The module cast in place of each reload, whose extra hits then stay (ABA-388). Absent: none. */
  readonly castReload?: Source;
  readonly foes: readonly Foe[];
  /** Every random choice of the fight's: the one its enemies' fights share. */
  readonly roller: Roller;
  /** How a fight against a group takes its next target (BIBLE §18). Absent: one enemy. */
  readonly group?: { readonly targeting: Targeting; readonly retarget: number };
} & VolleySetup;

export type { TimedHit } from './onRecord';

/** The handlers' own: the setup, and the hits and ticks as they land, each with its enemy. */
export type Context = Setup & Landed & Marks;

/** Whether an Incarnon weapon is in its form at a time: a melee weapon's lasts until it runs out. */
export const isInForm = ({ incarnon }: Fighting, at: number): boolean =>
  incarnon?.isForm === true && (incarnon.until === undefined || at < incarnon.until);
