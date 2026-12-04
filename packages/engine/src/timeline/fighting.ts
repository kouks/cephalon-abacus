import type { TickTrace } from '@/trace/hitTrace';

import type { BeamRamp } from './beam';
import type { ComboSetup, ComboState } from './combo';
import type { Cycle } from './cycle';
import type { EnemyState } from './enemyState';
import type { TimelineEvent } from './events';
import type { Fight, PelletHit } from './pellet';
import type { Strike } from './strikes';
import type { Pulsing } from './pulse';
import type { CycleState } from './weaponCycle';

/**
 * A fight as it stands: the enemy, where the weapon is in its cycle, the statuses whose stacks tick
 * on a running pulse, and when the enemy died.
 */
export type Fighting = {
  readonly enemy: EnemyState;
  readonly cycle: CycleState;
  readonly pulsing: Pulsing;
  /** How far a beam had ramped up at its last shot. Absent: no beam, or none fired yet. */
  readonly beam?: BeamRamp;
  /** The weapon has reloaded, which clears some extra hits (Resupply). Absent: not yet. */
  readonly reloaded?: true;
  /** A melee weapon's combo counter (BIBLE §12). Absent: any other weapon. */
  readonly combo?: ComboState;
  /** A rotation's next attack is its heavy attack. Absent: no rotation. */
  readonly heavyNext?: boolean;
  readonly diedAt?: number;
};

/** One pellet's hit on one part, and when it landed. */
export type TimedHit = PelletHit & { readonly at: number };

/** A rotation's heavy attack: the count it waits for, what it strikes, and its cycle (BIBLE §12). */
export type RotationSetup = {
  readonly at: number;
  readonly heavy: ComboSetup;
  readonly cycle: Cycle;
};

/** One firing mode against one enemy: how it fires, what each shot strikes, and the enemy. */
export type Setup = {
  readonly cycle: Cycle;
  readonly strikes: readonly Strike[];
  /** A melee weapon's combo, and its strikes at each count. Absent: any other weapon. */
  readonly combo?: ComboSetup;
  /** A melee rotation: its swings are the firing mode's, until its heavy attack. Absent: none. */
  readonly rotation?: RotationSetup;
  readonly fight: Fight;
  readonly enemy: EnemyState;
};

/** The handlers' own: the setup, and the hits and ticks as they land. */
export type Context = Setup & { readonly hits: TimedHit[]; readonly ticks: TickTrace[] };

/** The enemy dies at the moment its health is gone. */
export const deathOf = ({ left }: EnemyState, at: number): readonly TimelineEvent[] =>
  left.health <= 0 ? [{ kind: 'enemyDeath', at }] : [];
