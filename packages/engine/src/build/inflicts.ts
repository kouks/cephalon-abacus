import type { Library } from '@abacus/data/load/library';
import type { Proc } from '@abacus/data/schema/status';
import type { Weapon } from '@abacus/data/schema/weapon';

import { procHooksOf } from '@/hooks/procHooks';

import type { Equipped } from './equip';
import type { Collected, Inflict, Inflicted } from './types';

/** What the equipped modules inflict, at their rank: Secondary Cryogenic's 3 Cold a Puncture. */
export const collectInflicts = (equipped: readonly Equipped[]): readonly Inflict[] =>
  equipped.flatMap(({ module, share }) =>
    (module.inflicts ?? []).map(({ onProc, status, count, reach }) => ({
      onProc,
      status,
      count: count * share,
      source: { id: module.id, name: module.name },
      ...(reach === undefined ? {} : { reach }),
    })),
  );

/**
 * What the equipped modules bring to a weapon's procs: the stacks they inflict, the statuses they
 * force on every hit (Valence Formation's, ABA-545), and the hooks that add procs, theirs or the
 * weapon's (BIBLE §14).
 */
export const procsBrought = (equipped: readonly Equipped[], weapon: Weapon, library: Library) => ({
  inflicts: collectInflicts(equipped),
  forcedProcs: equipped.flatMap(({ module }) => module.forcedProcs ?? []),
  ...procHooksOf(
    {
      shares: new Map([
        ...(weapon.perkHooks ?? []).map((id) => [id, 1] as const),
        ...equipped.flatMap(({ module, share }) =>
          (module.hooks ?? []).map((id) => [id, share] as const),
        ),
      ]),
      sources: new Map(
        equipped.flatMap(({ module }) =>
          (module.hooks ?? []).map((id) => [id, { id: module.id, name: module.name }] as const),
        ),
      ),
    },
    library,
  ),
});

/** The stacks a hit's procs make the modules inflict: each proc of theirs, × their count. */
export const inflictedBy = (
  procs: readonly Proc[],
  inflicts: readonly Inflict[],
): readonly Inflicted[] =>
  inflicts.flatMap(({ onProc, count, ...inflicted }) => {
    const procced = procs
      .filter((proc) => proc.status === onProc)
      .reduce((sum, proc) => sum + proc.count, 0);
    return procced === 0 ? [] : [{ ...inflicted, count: procced * count }];
  });

/** What an attack's procs bring of the build: the stacks modules inflict and the hooks that add procs. */
export const procsOf = (
  { inflicts, procHooks }: Pick<Collected, 'inflicts' | 'procHooks'>,
  attackTags: ReadonlySet<string>,
) => ({
  inflicts,
  ...(procHooks === undefined ? {} : { procHooks: { ...procHooks, attackTags } }),
});
