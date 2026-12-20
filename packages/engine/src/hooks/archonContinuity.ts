import type { Proc } from '@abacus/data/schema/status';

import type { AddedProcs, LaterContext } from './registry';

/**
 * Archon Continuity (its page, ABA-637): an ability's Toxin procs bring one Corrosive proc, however
 * many come at once, and an exalted weapon's hits are an ability's, with the Toxin an arcane such as
 * Secondary Encumber adds. Other weapons' hits are no ability's.
 */
export const archonContinuity = (
  { attackTags, added }: LaterContext,
  procs: readonly Proc[],
): readonly AddedProcs[] => {
  const rolled = procs.find(({ status }) => status === 'poison')?.count ?? 0;
  const count = Math.min(rolled + (added.get('poison') ?? 0), 1);
  return attackTags.has('POWER_WEAPON') && count > 0 ? [{ among: ['corrosion'], count }] : [];
};
