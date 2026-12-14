import type { Source } from '@/build/types';

import type { TimelineEvent } from './events';
import type { Fighting } from './fighting';

type Handled = { readonly state: Fighting; readonly next: readonly TimelineEvent[] };

/**
 * A reload starts: it clears the extra hits a reload clears, or, where the build casts a module in
 * its place, it is a cast of that module, and they stay (ABA-388).
 */
export const reloading = (
  caster: Source | undefined,
  { state, next }: Handled,
  at: number,
): Handled =>
  caster === undefined
    ? { state: { ...state, reloaded: true }, next }
    : { state, next: [...next, { kind: 'cast', at, source: caster }] };
