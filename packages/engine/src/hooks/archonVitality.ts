import type { Proc } from '@abacus/data/schema/status';

import type { AddedProcs, ProcContext } from './registry';

/**
 * Archon Vitality (ABA-552): "Status Effects from abilities that deal Heat Damage will be applied
 * twice" (its page), and an exalted weapon's hits are an ability's, so each of their Heat procs
 * comes twice (Pavel). Other weapons' hits are no ability's.
 */
export const archonVitality = (
  { attackTags }: ProcContext,
  procs: readonly Proc[],
): readonly AddedProcs[] => {
  const heat = procs.find(({ status }) => status === 'ignite')?.count ?? 0;
  return attackTags.has('POWER_WEAPON') && heat > 0 ? [{ among: ['ignite'], count: heat }] : [];
};
