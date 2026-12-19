import { useMemo } from 'react';

import { formedIn } from '@/target/group';

import { groupStatsOf } from '../groupStats';
import { enemyStatsOf } from '../results';
import { enemyStateWords, targetWords } from '../targetWords';
import type { TargetSummaryProps } from './TargetSummary';

/** The enemy's stats, or a battle group's make-up and effective health (ABA-577), once evaluated. */
const useStats = ({ scenario, library, enemy, effectiveHealth }: TargetSummaryProps) => {
  const isEvaluated = enemy !== undefined;
  // It works out every kind's effective health, so only as the scenario changes.
  const group = useMemo(
    () => (isEvaluated ? groupStatsOf(scenario, library) : []),
    [isEvaluated, scenario, library],
  );
  return scenario.group === undefined
    ? { label: 'The enemy at its level', stats: enemyStatsOf(enemy, effectiveHealth) }
    : { label: 'The group at its level', stats: group };
};

/** "Lancer · level 165", which changes it, Steel Path as a checkbox, and what is on it: "Viral 10". */
export const useTargetSummary = (props: TargetSummaryProps) => {
  const { scenario, library, onTargetChange } = props;
  const { enemy } = scenario;
  const statusName = (status: string) => library.statuses.get(status)?.name ?? status;
  // The checkbox says Steel Path, so the words leave it out.
  const target = targetWords({ ...scenario, enemy: { ...enemy, steelPath: false } }, library);
  return {
    target,
    formation: formedIn(scenario)?.formation,
    // What it does, then what it shows, so a voice command of either finds it.
    changeLabel: `Change target, ${target}`,
    isSteelPath: enemy.steelPath,
    handleSteelPathChange: (steelPath: boolean) => {
      onTargetChange({ ...scenario, enemy: { ...enemy, steelPath } });
    },
    onEnemy: enemyStateWords(enemy, statusName).join(' · '),
    ...useStats(props),
  };
};
