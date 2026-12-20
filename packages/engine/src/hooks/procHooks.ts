import type { Library } from '@abacus/data/load/library';

import type { Hook } from './registry';
import { HOOKS } from './registry';

/** The hooks a build names that add procs to its hits or spread them, and what they read (BIBLE §14). */
export type ProcHooks = {
  readonly ids: readonly string[];
  readonly basesOf: ReadonlyMap<string, readonly string[]>;
  /** Each hook's module's rank, as a share of its most: 1 for the weapon's own. */
  readonly shares: ReadonlyMap<string, number>;
  /** The attack's tags, which `buildAttack` adds: Archon Vitality reads `POWER_WEAPON`. */
  readonly attackTags?: ReadonlySet<string>;
};

/** Each combined status's base statuses, from the damage types its type combines (BIBLE §6). */
const basesOf = ({ damageTypes }: Library): ReadonlyMap<string, readonly string[]> =>
  new Map(
    [...damageTypes.values()].flatMap(({ proc, combinesFrom = [] }) => {
      const bases = combinesFrom.flatMap((type) => damageTypes.get(type)?.proc ?? []);
      return proc === undefined || bases.length === 0 ? [] : [[proc, bases] as const];
    }),
  );

const ON_HITS = ['addProcs', 'addLaterProcs', 'addCritProcs', 'spreadHit'] as const;

const actsOnHits = (hook: Hook | undefined) => ON_HITS.some((kind) => hook?.[kind] !== undefined);

/**
 * The hooks named that add procs, if any (Primary Debilitate's), by their module's rank share, with
 * the bases they read.
 */
export const procHooksOf = (
  shares: ReadonlyMap<string, number>,
  library: Library,
): { readonly procHooks?: ProcHooks } => {
  const adding = [...shares.keys()].filter((id) => actsOnHits(HOOKS.get(id)));
  return adding.length === 0
    ? {}
    : { procHooks: { ids: adding, basesOf: basesOf(library), shares } };
};
