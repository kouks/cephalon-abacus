import type { RankStepProps } from './RankStep';

/** One down and one up, each where the rank has room. */
export const useRankStep = ({ name, rank, max, onChange }: RankStepProps) => ({
  lower: {
    label: `Lower ${name}'s rank`,
    icon: 'minus' as const,
    ...(rank > 0 && { onPress: () => onChange(rank - 1) }),
  },
  raise: {
    label: `Raise ${name}'s rank`,
    icon: 'plus' as const,
    ...(rank < max && { onPress: () => onChange(rank + 1) }),
  },
});
