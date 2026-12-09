import { wordsOf } from '@/format/names';
import { formatStat } from '@/format/numbers';

import { effortWords } from '../results';
import type { TargetSummaryProps } from './TargetSummary';

/** "Lancer · level 165 · Steel Path", and "Head 60% · 20 m · Viral 10". */
export const useTargetSummary = ({ scenario, library }: TargetSummaryProps) => {
  const { id, level, steelPath } = scenario.enemy;
  const name = library.enemies.get(id)?.name ?? wordsOf(id);
  const statusName = (status: string) => library.statuses.get(status)?.name ?? status;
  return {
    target: [name, `level ${formatStat(level)}`, ...(steelPath ? ['Steel Path'] : [])].join(' · '),
    effort: effortWords(scenario, statusName).join(' · '),
  };
};
