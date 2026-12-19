import { enemyStatsOf } from '../results';
import { enemyStateWords, targetWords } from '../targetWords';
import type { TargetSummaryProps } from './TargetSummary';

/** "Lancer · level 165", which changes it, Steel Path as a checkbox, and what is on it: "Viral 10". */
export const useTargetSummary = (props: TargetSummaryProps) => {
  const { scenario, library, onTargetChange } = props;
  const { enemy } = scenario;
  const statusName = (status: string) => library.statuses.get(status)?.name ?? status;
  // The checkbox says Steel Path, so the words leave it out.
  const target = targetWords({ ...scenario, enemy: { ...enemy, steelPath: false } }, library);
  return {
    target,
    // What it does, then what it shows, so a voice command of either finds it.
    changeLabel: `Change target, ${target}`,
    isSteelPath: enemy.steelPath,
    handleSteelPathChange: (steelPath: boolean) => {
      onTargetChange({ ...scenario, enemy: { ...enemy, steelPath } });
    },
    onEnemy: enemyStateWords(enemy, statusName).join(' · '),
    // A battle group has no one enemy's stats (ABA-593).
    stats: scenario.group === undefined ? enemyStatsOf(props.enemy, props.effectiveHealth) : [],
  };
};
