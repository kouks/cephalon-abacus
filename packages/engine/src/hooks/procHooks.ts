import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';

import type { Source } from '@/build/types';

import type { Hook } from './registry';
import { HOOKS } from './registry';

/** The hooks a build names that add procs to its hits or spread them, and what they read (BIBLE §14). */
export type ProcHooks = {
  readonly ids: readonly string[];
  readonly basesOf: ReadonlyMap<string, readonly string[]>;
  /** Each hook's module's rank, as a share of its most: 1 for the weapon's own. */
  readonly shares: ReadonlyMap<string, number>;
  /** Each hook's module, which the extra hits it adds name: none of the weapon's own. */
  readonly sources: ReadonlyMap<string, Source>;
  /** The damage type whose status each is: Toxin's poison. */
  readonly typeOf: ReadonlyMap<string, DamageType>;
  /** The attack's tags, which `buildAttack` adds: Archon Vitality reads `POWER_WEAPON`. */
  readonly attackTags?: ReadonlySet<string>;
  /** They read each status as one proc at most: of a hit a hook added, whose 6 stacks come at once. */
  readonly asOne?: true;
};

/** Each combined status's base statuses, from the damage types its type combines (BIBLE §6). */
const basesOf = ({ damageTypes }: Library): ReadonlyMap<string, readonly string[]> =>
  new Map(
    [...damageTypes.values()].flatMap(({ proc, combinesFrom = [] }) => {
      const bases = combinesFrom.flatMap((type) => damageTypes.get(type)?.proc ?? []);
      return proc === undefined || bases.length === 0 ? [] : [[proc, bases] as const];
    }),
  );

const typesOf = ({ damageTypes }: Library): ReadonlyMap<string, DamageType> =>
  new Map(
    [...damageTypes.values()].flatMap(({ id, proc }) =>
      proc === undefined ? [] : [[proc, id] as const],
    ),
  );

const ON_HITS = [
  ...(['addProcs', 'addLaterProcs', 'addCritProcs', 'addHits', 'spreadHit'] as const),
  'collapses',
] as const;

const actsOnHits = (hook: Hook | undefined) => ON_HITS.some((kind) => hook?.[kind] !== undefined);

/**
 * The hooks named that add procs or hits, if any (Primary Debilitate's), by their module's rank share,
 * with the bases and the types they read.
 */
export const procHooksOf = (
  { shares, sources }: Pick<ProcHooks, 'shares' | 'sources'>,
  library: Library,
): { readonly procHooks?: ProcHooks } => {
  const adding = [...shares.keys()].filter((id) => actsOnHits(HOOKS.get(id)));
  return adding.length === 0
    ? {}
    : {
        procHooks: {
          ...{ ids: adding, shares, sources },
          ...{ basesOf: basesOf(library), typeOf: typesOf(library) },
        },
      };
};

/** The statuses whose ticks still to come the attack's hits land at once: Harmony's heavy attacks'. */
export const collapsedBy = ({ ids, attackTags = new Set() }: ProcHooks): readonly string[] =>
  ids.flatMap((id) => HOOKS.get(id)?.collapses?.({ attackTags }) ?? []);
