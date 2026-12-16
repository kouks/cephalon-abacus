import type { Proc } from '@abacus/data/schema/status';

import type { BuiltAttack } from '@/build/buildAttack';
import type { Patched } from '@/hooks/patchAttack';
import type { AddedProcs } from '@/hooks/registry';
import { HOOKS } from '@/hooks/registry';

import { merged } from './procs';
import type { Roller } from './roller';

type Hooked = {
  readonly procs: readonly Proc[];
  /** Those of `procs` that come on a 0-damage extra hit (Primary Debilitate's). */
  readonly extra: readonly Proc[];
  readonly hooked: readonly Patched[];
};

/** Where the hit lands, and what rolls its procs. */
type Rolled = { readonly roller: Roller; readonly weakPoint: boolean };

type Picked = { readonly counts: ReadonlyMap<string, number>; readonly onExtraHit: boolean };

/** What a hook adds, as many as the roller counts, each one of its statuses as the roller picks. */
const pickedBy = (added: readonly AddedProcs[], roller: Roller): readonly Picked[] =>
  added.map(({ among, count, onExtraHit = false }) => ({
    counts: roller.pick(new Map(among.map((status) => [status, 1])), roller.count(count)),
    onExtraHit,
  }));

const countsOf = (procs: readonly Proc[]) =>
  new Map(procs.map(({ status, count }) => [status, count]));

const countsIn = (picked: readonly Picked[]) => picked.map(({ counts }) => counts);

/**
 * A hit's procs, with those the build's hooks add from the stacks on the enemy (BIBLE §14): Primary
 * Debilitate's base status, Secondary Encumber's random one, Melee Afflictions' stacks. The trace
 * names each hook that added some, as having changed `procs`.
 */
export const withHookProcs = (
  built: BuiltAttack,
  procs: readonly Proc[],
  { roller, weakPoint }: Rolled,
): Hooked => {
  const { procHooks, stacks = new Map<string, number>(), assumptions } = built;
  if (procHooks === undefined) return { procs, extra: [], hooked: [] };
  const { stats } = built;
  const context = {
    stacks,
    basesOf: procHooks.basesOf,
    pellets: stats.multishot.value,
    fireRate: stats.fireRate.value,
    weakPoint,
    assumptions,
  };
  const added = procHooks.ids.map((id) => {
    const share = procHooks.shares.get(id) ?? 1;
    const picked = pickedBy(HOOKS.get(id)?.addProcs?.({ ...context, share }, procs) ?? [], roller);
    return { id, picked: picked.filter(({ counts }) => counts.size > 0) };
  });
  const picked = added.flatMap((each) => each.picked);
  return {
    procs: merged(countsOf(procs), ...countsIn(picked)),
    extra: merged(...countsIn(picked.filter(({ onExtraHit }) => onExtraHit))),
    hooked: added
      .filter((each) => each.picked.length > 0)
      .map(({ id }) => ({ id, fields: ['procs'] })),
  };
};
