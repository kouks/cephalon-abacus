import { effortWords, targetWords } from '../results';
import type { TargetSummaryProps } from './TargetSummary';

/** "Lancer · level 165 · Steel Path", and "Head 60% · 20 m · Viral 10". */
export const useTargetSummary = ({ scenario, library }: TargetSummaryProps) => {
  const statusName = (status: string) => library.statuses.get(status)?.name ?? status;
  return {
    target: targetWords(scenario, library),
    effort: effortWords(scenario, statusName).join(' · '),
  };
};
