import { capacityLabel, capacityUsed } from '../capacity';
import { listedProblems } from '../grid';
import type { ModCapacityProps } from './ModCapacity';

/** The capacity used of what the weapon has, over it or not, and every problem in words. */
export const useModCapacity = (props: ModCapacityProps) => {
  const { used, total } = capacityUsed(props.weapon, [...props.slots, props.exilus], props.bonus);
  const problems = listedProblems(props);
  return {
    used,
    total,
    isOver: used > total,
    valueLabel: capacityLabel(used, total),
    forma: `${String(props.forma)} Forma`,
    problems,
    problemCount: `${String(problems.length)} ${problems.length === 1 ? 'problem' : 'problems'}`,
  };
};
