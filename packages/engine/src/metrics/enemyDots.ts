import type { Library } from '@abacus/data/load/library';
import type { DotStack, Scenario } from '@abacus/data/schema/scenario';

import type { Warning } from '@/build/types';
import type { Defence } from '@/resolve/defence';

import { mostOf } from './enemyStatuses';

type OnEnemy = { readonly dots: readonly DotStack[]; readonly warnings: readonly Warning[] };

const countOf = (dots: readonly DotStack[]) => dots.reduce((sum, { count }) => sum + count, 0);

/** The newest of the stacks up to the most, the last stated being the newest: the oldest go first. */
const newest = (dots: readonly DotStack[], most: number): readonly DotStack[] => {
  let excess = countOf(dots) - most;
  return dots.flatMap((dot) => {
    const cut = Math.min(dot.count, Math.max(excess, 0));
    excess -= cut;
    return dot.count > cut ? [{ ...dot, count: dot.count - cut }] : [];
  });
};

/**
 * The DoT stacks the scenario puts on the enemy (BIBLE §8, T-51), at no more than it takes: Gas's 10.
 * A status the library doesn't have warns, and so does one whose stacks tick on their own, which have
 * no pulse to show and are there for Melee Afflictions to read (T-139).
 */
export const enemyDots = (
  { id, dots = [] }: Scenario['enemy'],
  library: Library,
  { left }: Pick<Defence, 'left'>,
): OnEnemy => {
  const statusCaps = library.enemies.get(id)?.statusCaps;
  const enemy = {
    ...(statusCaps === undefined ? {} : { statusCaps }),
    hasOverguard: left.overguard > 0,
  };
  const statuses = [...new Set(dots.map(({ status }) => status))];
  const results = statuses.map((status): OnEnemy => {
    const known = library.statuses.get(status);
    if (known === undefined) return { dots: [], warnings: [{ code: 'unknownStatus', status }] };
    if (known.dot === undefined) return { dots: [], warnings: [{ code: 'ticksAlone', status }] };
    const stated = dots.filter((dot) => dot.status === status);
    const most = mostOf(status, library, enemy);
    const stacks = countOf(stated);
    const warnings: readonly Warning[] = [
      ...(known.dot.ticksTogether === true ? [] : [{ code: 'ticksAlone', status } as const]),
      ...(stacks > most ? [{ code: 'statusAboveMost', status, stacks, most } as const] : []),
    ];
    return { dots: newest(stated, most), warnings };
  });
  return {
    dots: results.flatMap((result) => result.dots),
    warnings: results.flatMap((result) => result.warnings),
  };
};
