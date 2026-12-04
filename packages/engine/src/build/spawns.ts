import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';

import type { CollectedSpawn } from './types';

/** An extra hit an attack's hits make, of one damage type, and the status it procs (BIBLE §13). */
export type Spawn = Omit<CollectedSpawn, 'damageType'> & {
  readonly damageType: DamageType;
  /** Absent: its type procs none. */
  readonly status?: string;
};

/**
 * The extra hits of an attack's hits.
 * shortcut: a spawn of the hit's own types (Melee Duplicate) makes none yet, until ABA-34.
 */
export const spawnsOf = (
  spawns: readonly CollectedSpawn[],
  { damageTypes }: Pick<Library, 'damageTypes'>,
): readonly Spawn[] =>
  spawns.flatMap((spawn) => {
    const { damageType } = spawn;
    if (damageType === 'weapon') return [];
    const status = damageTypes.get(damageType)?.proc;
    return [{ ...spawn, damageType, ...(status === undefined ? {} : { status }) }];
  });
