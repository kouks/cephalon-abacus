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
  /** Those of `procs` that come on a crit alone (Hunter Munitions'), as likely as the hit crits. */
  readonly critOnly: readonly Proc[];
  readonly hooked: readonly Patched[];
};

/** Where the hit lands, how much of it crits (0 or 1 drawn), and what rolls its procs. */
type Rolled = { readonly roller: Roller; readonly weakPoint: boolean; readonly crit: number };

type Picked = { readonly counts: ReadonlyMap<string, number>; readonly onExtraHit: boolean };

type Added = { readonly id: string; readonly picked: readonly Picked[] };

/** What a hook adds, as many as the roller counts, each one of its statuses as the roller picks. */
const pickedBy = (added: readonly AddedProcs[], roller: Roller): readonly Picked[] =>
  added.map(({ among, count, each = 1, onExtraHit = false }) => ({
    counts: roller.pick(new Map(among.map((status) => [status, 1])), roller.count(count) * each),
    onExtraHit,
  }));

const countsOf = (procs: readonly Proc[]) =>
  new Map(procs.map(({ status, count }) => [status, count]));

/** A hit's procs as the hooks read them: Archon Vitality adds one to Melee Afflictions' 6 (its page). */
const readBy = ({ procHooks }: BuiltAttack, procs: readonly Proc[]): readonly Proc[] =>
  procHooks?.asOne === true
    ? procs.map(({ status, count }) => ({ status, count: Math.min(count, 1) }))
    : procs;

const countsIn = (picked: readonly Picked[]) => picked.map(({ counts }) => counts);

const pickedIn = (added: readonly Added[]) => added.flatMap(({ picked }) => picked);

const named = (id: string, picked: readonly Picked[]): Added => ({
  id,
  picked: picked.filter(({ counts }) => counts.size > 0),
});

/**
 * The procs the hooks add on the hit, those they add after the others', then those they add if it
 * crits, as likely as it does.
 */
const addedBy = (
  built: BuiltAttack,
  procs: readonly Proc[],
  { roller, weakPoint, crit }: Rolled,
) => {
  const { procHooks, stacks = new Map<string, number>(), assumptions, stats } = built;
  const {
    ids = [],
    basesOf = new Map<string, readonly string[]>(),
    attackTags = new Set<string>(),
  } = procHooks ?? {};
  const pellets = stats.multishot.value;
  const context = {
    stacks,
    basesOf,
    pellets,
    ...(built.combo === undefined ? {} : { combo: built.combo }),
    fireRate: stats.fireRate.value,
    weakPoint,
    attackTags,
    assumptions,
  };
  const contextOf = (id: string) => ({ ...context, share: procHooks?.shares.get(id) ?? 1 });
  const own = ids.map((id) =>
    named(id, pickedBy(HOOKS.get(id)?.addProcs?.(contextOf(id), procs) ?? [], roller)),
  );
  const added = countsOf(merged(...countsIn(pickedIn(own))));
  const later = ids.map((id) => {
    const adding = HOOKS.get(id)?.addLaterProcs?.({ ...contextOf(id), added }, procs);
    return named(id, pickedBy(adding ?? [], roller));
  });
  const onCrit = ids.map((id) => {
    const adding = HOOKS.get(id)?.addCritProcs?.({ ...contextOf(id), added }, procs);
    const likely = (adding ?? []).map((each) => ({ ...each, count: each.count * crit }));
    return named(id, pickedBy(likely, roller));
  });
  return { own: [...own, ...later], onCrit };
};

/**
 * A hit's procs, with those the build's hooks add from the stacks on the enemy (BIBLE §14): Primary
 * Debilitate's base status, Secondary Encumber's random one, Archon Continuity's Corrosive after
 * them, Hunter Munitions' Slash on a crit. The trace names each hook that added some, as having
 * changed `procs`.
 */
export const withHookProcs = (
  built: BuiltAttack,
  procs: readonly Proc[],
  rolled: Rolled,
): Hooked => {
  if (built.procHooks === undefined) return { procs, extra: [], critOnly: [], hooked: [] };
  const { own, onCrit } = addedBy(built, readBy(built, procs), rolled);
  const picked = [...pickedIn(own), ...pickedIn(onCrit)];
  return {
    procs: merged(countsOf(procs), ...countsIn(picked)),
    extra: merged(...countsIn(picked.filter(({ onExtraHit }) => onExtraHit))),
    critOnly: merged(...countsIn(pickedIn(onCrit))),
    hooked: [...own, ...onCrit]
      .filter((each) => each.picked.length > 0)
      .map(({ id }) => ({ id, fields: ['procs'] })),
  };
};
