import type { Library } from '@abacus/data/load/library';

import type { Moment } from './contributions';
import type { Selection } from './selectEffects';
import { contributionsTo } from './totalBuckets';
import type { Collected, CollectedEffect, Contribution } from './types';

/** What a hit meets on the enemy that effects scale with: its status types, and each status's stacks. */
export type Met = {
  readonly statusTypes: number;
  /** By status id: shares in expected value. */
  readonly stacks: ReadonlyMap<string, number>;
};

/** What the effects that scale with what a hit meets add to its attack's buckets there. */
export type AtHit = (met: Met) => readonly Contribution[];

const scalesAtHit = ({ times }: CollectedEffect) =>
  times.some((name) => name === 'statusType' || name.startsWith('stacksOf:'));

/** The stacks of the status each damage type procs, by the type. */
const stacksByType = ({ damageTypes }: Library, stacks: ReadonlyMap<string, number>) =>
  new Map(
    [...damageTypes.values()].flatMap(({ id, proc }) => {
      const count = proc === undefined ? undefined : stacks.get(proc);
      return count === undefined ? [] : [[id, count] as const];
    }),
  );

type Where = { readonly selection: Selection; readonly moment: Moment };

/**
 * The effects that scale with what a hit meets on the enemy, worked out there (BIBLE §5, §13):
 * Condition Overload's status types, Secondary Shiver's Cold stacks. Undefined: there are none.
 */
export const atHitOf = (
  collected: Collected,
  library: Library,
  { selection, moment }: Where,
): AtHit | undefined => {
  const effects = collected.effects.filter(scalesAtHit);
  if (effects.length === 0) return undefined;
  const scaling = { ...collected, effects };
  return ({ statusTypes, stacks }) => {
    const variables = {
      ...moment.variables,
      statusType: statusTypes,
      stacksOf: stacksByType(library, stacks),
    };
    return contributionsTo(scaling, library, { selection, moment: { ...moment, variables } });
  };
};
