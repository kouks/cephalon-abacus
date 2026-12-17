import type { Proc } from '@abacus/data/schema/status';

import type { Equipped } from './equip';
import type { Collected, Inflict, Inflicted } from './types';

/** What the equipped modules inflict, at their rank: Secondary Cryogenic's 3 Cold a Puncture. */
export const collectInflicts = (equipped: readonly Equipped[]): readonly Inflict[] =>
  equipped.flatMap(({ module, share }) =>
    (module.inflicts ?? []).map(({ onProc, status, count }) => ({
      onProc,
      status,
      count: count * share,
      source: { id: module.id, name: module.name },
    })),
  );

/** The stacks a hit's procs make the modules inflict: each proc of theirs, × their count. */
export const inflictedBy = (
  procs: readonly Proc[],
  inflicts: readonly Inflict[],
): readonly Inflicted[] =>
  inflicts.flatMap(({ onProc, status, count, source }) => {
    const procced = procs
      .filter((proc) => proc.status === onProc)
      .reduce((sum, proc) => sum + proc.count, 0);
    return procced === 0 ? [] : [{ status, count: procced * count, source }];
  });

/** What an attack's procs bring of the build: the stacks modules inflict and the hooks that add procs. */
export const procsOf = (
  { inflicts, procHooks }: Pick<Collected, 'inflicts' | 'procHooks'>,
  attackTags: ReadonlySet<string>,
) => ({
  inflicts,
  ...(procHooks === undefined ? {} : { procHooks: { ...procHooks, attackTags } }),
});
