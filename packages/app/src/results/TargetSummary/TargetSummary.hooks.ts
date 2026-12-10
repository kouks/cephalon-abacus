import { effortWords, targetWords } from '../results';
import type { TargetSummaryProps } from './TargetSummary';

/** "Lancer · level 165", Steel Path as a checkbox, and "Head 60% · 20 m · Viral 10". */
export const useTargetSummary = ({ scenario, library, onTargetChange }: TargetSummaryProps) => {
  const { enemy } = scenario;
  const statusName = (status: string) => library.statuses.get(status)?.name ?? status;
  return {
    // The checkbox says Steel Path, so the words leave it out.
    target: targetWords({ ...scenario, enemy: { ...enemy, steelPath: false } }, library),
    isSteelPath: enemy.steelPath,
    handleSteelPathChange: (steelPath: boolean) => {
      onTargetChange({ ...scenario, enemy: { ...enemy, steelPath } });
    },
    effort: effortWords(scenario, statusName).join(' · '),
  };
};
