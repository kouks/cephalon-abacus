import type { Library } from '@abacus/data/load/library';

import type { Moment } from './contributions';
import type { Selection } from './selectEffects';
import { contributionsTo } from './totalBuckets';
import type { Collected, CollectedEffect, Contribution } from './types';

const scalesWithStatusTypes = ({ times }: CollectedEffect) => times.includes('statusType');

type Where = { readonly selection: Selection; readonly moment: Moment };

/**
 * What each status type on the target adds to an attack's buckets: the effects that scale with them,
 * at one (Condition Overload, BIBLE §5). A hit adds as many times this as it meets status types.
 */
export const perStatusTypeOf = (
  collected: Collected,
  library: Library,
  { selection, moment }: Where,
): readonly Contribution[] => {
  const effects = collected.effects.filter(scalesWithStatusTypes);
  if (effects.length === 0) return [];
  const atOne = { ...moment, variables: { ...moment.variables, statusType: 1 } };
  return contributionsTo({ ...collected, effects }, library, { selection, moment: atOne });
};
