import type { Role } from '@abacus/data/schema/enemy';

import type { Point } from '@/group/formations';

import type { EnemyState } from './enemyState';
import type { Fight } from './pellet';
import type { Pulsing } from './pulse';

/** One enemy of a fight as it starts: what hits on it meet, its state, and where it stands. */
export type Foe = {
  /** Its kind: the library's id. */
  readonly id: string;
  readonly fight: Fight;
  readonly start: EnemyState;
  /** Where it stands, in metres: the player at the origin, facing along y. */
  readonly place: Point;
  /** Its max health, without what the Steel Path adds (ABA-640). */
  readonly health: number;
  /** What value targeting makes of it (BIBLE §18). */
  readonly role: Role;
};

/** One enemy of a fight as it stands: its state, the statuses whose stacks tick on a running pulse, and when it died. */
export type FoeNow = {
  readonly enemy: EnemyState;
  readonly pulsing: Pulsing;
  readonly diedAt?: number;
};
