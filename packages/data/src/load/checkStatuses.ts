import type { DamageTypeRule } from '@/schema/damageTypeRule';
import type { Module } from '@/schema/module';
import type { Stance, StanceHit } from '@/schema/stance';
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

type Path = readonly (string | number)[];

/** A status an item names, and where. */
type Named = readonly [path: Path, status: string];

const forcedIn = (
  procs: readonly { readonly status: string }[] | undefined,
  path: Path,
): readonly Named[] =>
  (procs ?? []).map(({ status }, at) => [[...path, 'forcedProcs', at, 'status'], status] as const);

const hitProcs = (hits: readonly StanceHit[], path: Path) =>
  hits.flatMap(({ forcedProcs }, at) => forcedIn(forcedProcs, [...path, 'hits', at]));

const stanceProcs = ({ combos }: Stance): readonly Named[] =>
  combos.flatMap(({ swings }, combo) =>
    swings.flatMap(({ hits }, swing) => hitProcs(hits, ['combos', combo, 'swings', swing])),
  );

const weaponProcs = ({ attacks }: Weapon): readonly Named[] =>
  attacks.flatMap(({ forcedProcs }, at) => forcedIn(forcedProcs, ['attacks', at]));

const moduleProcs = ({ inflicts = [], forcedProcs }: Module): readonly Named[] => [
  ...forcedIn(forcedProcs, []),
  ...inflicts.flatMap(({ onProc, status }, at) => [
    [['inflicts', at, 'onProc'], onProc] as const,
    [['inflicts', at, 'status'], status] as const,
  ]),
];

/** Every status that attacks, stance hits and modules always inflict is in statuses.json. */
const checkForced = <Item>(
  located: readonly Located<Item>[],
  namedIn: (item: Item) => readonly Named[],
  { statuses }: Pick<Library, 'statuses'>,
): readonly LibraryError[] =>
  located.flatMap(({ item, file, index }) =>
    namedIn(item)
      .filter(([, status]) => !statuses.has(status))
      .map(([path, status]) => errorAt(file, ['items', index, ...path], missing(status))),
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

/** The statuses that damage types, attacks, stances, modules and other statuses name are in statuses.json. */
export const checkStatuses = (
  found: {
    readonly damageTypes: readonly Located<DamageTypeRule>[];
    readonly weapons: readonly Located<Weapon>[];
    readonly stances: readonly Located<Stance>[];
    readonly statuses: readonly Located<Status>[];
    readonly modules: readonly Located<Module>[];
  },
  library: Pick<Library, 'statuses'>,
): readonly LibraryError[] => [
  ...checkProcs(found.damageTypes, library),
  ...checkForced(found.weapons, weaponProcs, library),
  ...checkForced(found.stances, stanceProcs, library),
  ...checkForced(found.modules, moduleProcs, library),
  ...checkBreakProcs(found.statuses, library),
];
