import type { DamageTypeRule } from '@/schema/damageTypeRule';
import type { Status } from '@/schema/status';
import type { Weapon } from '@/schema/weapon';

import type { Library } from './library';
import type { LibraryError } from './libraryError';
import { errorAt } from './libraryError';
import { STATUSES_FILE } from './places';
import type { Located } from './readItems';

const missing = (status: string) => `No status "${status}" in ${STATUSES_FILE}`;

/** Every status a damage type procs is in statuses.json. */
const checkProcs = (
  located: readonly Located<DamageTypeRule>[],
  { statuses }: Pick<Library, 'statuses'>,
): readonly LibraryError[] =>
  located.flatMap(({ item, file, index }) =>
    item.proc === undefined || statuses.has(item.proc)
      ? []
      : [errorAt(file, ['items', index, 'proc'], missing(item.proc))],
  );

/** Every status an attack always inflicts is in statuses.json. */
const checkForced = (
  located: readonly Located<Weapon>[],
  { statuses }: Pick<Library, 'statuses'>,
): readonly LibraryError[] =>
  located.flatMap(({ item, file, index }) =>
    item.attacks.flatMap((attack, at) =>
      (attack.forcedProcs ?? []).flatMap(({ status }, forced) =>
        statuses.has(status)
          ? []
          : [
              errorAt(
                file,
                ['items', index, 'attacks', at, 'forcedProcs', forced, 'status'],
                missing(status),
              ),
            ],
      ),
    ),
  );

/** The proc a status gives on break is in statuses.json, and ticks on the enemy's pulse. */
const checkBreakProcs = (
  located: readonly Located<Status>[],
  { statuses }: Pick<Library, 'statuses'>,
): readonly LibraryError[] =>
  located.flatMap(({ item, file, index }) => {
    const proc = item.onBreak?.proc;
    if (proc === undefined) return [];
    const path = ['items', index, 'onBreak', 'proc'];
    if (!statuses.has(proc)) return [errorAt(file, path, missing(proc))];
    return statuses.get(proc)?.dot?.ticksTogether === true
      ? []
      : [errorAt(file, path, `"${proc}" doesn't tick on the enemy's pulse (ticksTogether)`)];
  });

/** The statuses that damage types, attacks and other statuses name are all in statuses.json. */
export const checkStatuses = (
  found: {
    readonly damageTypes: readonly Located<DamageTypeRule>[];
    readonly weapons: readonly Located<Weapon>[];
    readonly statuses: readonly Located<Status>[];
  },
  library: Pick<Library, 'statuses'>,
): readonly LibraryError[] => [
  ...checkProcs(found.damageTypes, library),
  ...checkForced(found.weapons, library),
  ...checkBreakProcs(found.statuses, library),
];
