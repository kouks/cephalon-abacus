import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Enemy } from '@abacus/data/schema/enemy';
import type { Stacking, Status } from '@abacus/data/schema/status';

import type { StatusRule } from './statuses';

/**
 * What decides the enemy's caps: its own, whether it has Overguard left, and the stacks the build adds
 * to a status's most, by status (Bore's +1 Weakened, ABA-492).
 */
export type Capped = Pick<Partial<Enemy>, 'statusCaps'> & {
  readonly hasOverguard?: boolean;
  readonly more?: ReadonlyMap<string, number>;
};

/** The enemy's own cap on a status: statusCaps names the damage type that procs it. */
const enemyCapOf = (
  id: string,
  { damageTypes }: Pick<Library, 'damageTypes'>,
  { statusCaps = {} }: Capped,
) =>
  Object.entries(statusCaps)
    .filter(([type]) =>
      [...damageTypes.values()].some((rule) => rule.id === type && rule.proc === id),
    )
    .map(([, cap]) => cap);

/** A capped status's most, with the stacks the build adds to it. */
const raised = (stacking: Stacking, more = 0): Stacking =>
  stacking.kind === 'capped' && more !== 0 ? { ...stacking, most: stacking.most + more } : stacking;

/**
 * A status, and how its stacks join on this enemy: to its most and the build's more, under the
 * enemy's own caps, and under the status's cap while the enemy has Overguard left (Cold's 4, the
 * wiki's Cold page).
 */
export const statusRuleOf = (
  id: string,
  library: Pick<Library, 'damageTypes' | 'statuses'>,
  enemy: Capped = {},
): StatusRule & { readonly status: Status } => {
  const status = must(library.statuses.get(id), `No status "${id}"`);
  const overguard =
    enemy.hasOverguard === true ? [status.overguardMost ?? Number.POSITIVE_INFINITY] : [];
  const caps = [...enemyCapOf(id, library, enemy), ...overguard];
  const cap = caps.length === 0 ? undefined : Math.min(...caps);
  return {
    status,
    stacking: raised(status.stacking, enemy.more?.get(id)),
    ...(cap === undefined || cap === Number.POSITIVE_INFINITY ? {} : { cap }),
  };
};
