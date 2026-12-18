import type { Source } from '@/build/types';

import type { TimelineEvent } from './events';
import { placedOn } from './events';
import type { Explosion } from './explosion';
import type { Fighting } from './fighting';
import type { Strike } from './strikes';

type Handled = { readonly state: Fighting; readonly next: readonly TimelineEvent[] };

type Throwing = { readonly at: number; readonly thrown?: readonly Strike[] | undefined };

/** What a reload throws as it starts, which lands on the target as an explosion does (the Catabolysts', ABA-459). */
const throwsOf = ({ at, thrown = [] }: Throwing): readonly Explosion[] =>
  thrown.length === 0
    ? []
    : [{ kind: 'explosion', at, weight: 1, firedAt: at, firstPellet: 0, strikes: thrown }];

/**
 * A reload starts: it throws what the weapon throws then, and clears the extra hits a reload clears,
 * or, where the build casts a module in its place, it is a cast of that module, and they stay
 * (ABA-388).
 */
export const reloading = (
  caster: Source | undefined,
  { state, next }: Handled,
  throwing: Throwing,
): Handled =>
  caster === undefined
    ? {
        state: { ...state, reloaded: true },
        next: [...next, ...placedOn(state.target, throwsOf(throwing))],
      }
    : { state, next: [...next, { kind: 'cast', at: throwing.at, source: caster }] };
