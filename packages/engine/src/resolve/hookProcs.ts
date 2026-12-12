import type { Proc } from '@abacus/data/schema/status';

import type { BuiltAttack } from '@/build/buildAttack';
import type { Patched } from '@/hooks/patchAttack';
import type { AddedProcs } from '@/hooks/registry';
import { HOOKS } from '@/hooks/registry';

import { merged } from './procs';
import type { Roller } from './roller';

type Hooked = { readonly procs: readonly Proc[]; readonly hooked: readonly Patched[] };

/** What a hook adds, as many as the roller counts, each one of its statuses as the roller picks. */
const pickedBy = (added: readonly AddedProcs[], roller: Roller) =>
  added.map(({ among, count }) =>
    roller.pick(new Map(among.map((status) => [status, 1])), roller.count(count)),
  );

const countsOf = (procs: readonly Proc[]) =>
  new Map(procs.map(({ status, count }) => [status, count]));

/**
 * A hit's procs, with those the build's hooks add from the stacks on the enemy (BIBLE §14): Primary
 * Debilitate's base status, Secondary Encumber's random one, Melee Afflictions' stacks. The trace names each hook that added some, as having changed `procs`.
 */
export const withHookProcs = (
  built: BuiltAttack,
  procs: readonly Proc[],
  roller: Roller,
): Hooked => {
  const { procHooks, stacks = new Map<string, number>(), assumptions } = built;
  if (procHooks === undefined || procs.length === 0) return { procs, hooked: [] };
  const pellets = built.stats.multishot.value;
  const context = { stacks, basesOf: procHooks.basesOf, pellets, assumptions };
  const added = procHooks.ids.map((id) => {
    const picked = pickedBy(HOOKS.get(id)?.addProcs?.(context, procs) ?? [], roller);
    return { id, picked: picked.filter((counts) => counts.size > 0) };
  });
  return {
    procs: merged(countsOf(procs), ...added.flatMap(({ picked }) => picked)),
    hooked: added
      .filter(({ picked }) => picked.length > 0)
      .map(({ id }) => ({ id, fields: ['procs'] })),
  };
};
