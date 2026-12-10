import type { RankStepProps } from './RankStep';

/** One down and one up, the one at its end disabled, its name saying so. */
export const useRankStep = ({ name, rank, max, onChange }: RankStepProps) => ({
  lower: {
    label: rank > 0 ? `Lower ${name}'s rank` : `Lower ${name}'s rank: at rank 0`,
    icon: 'minus' as const,
    isDisabled: rank <= 0,
    onPress: () => onChange(rank - 1),
  },
  raise: {
    label: rank < max ? `Raise ${name}'s rank` : `Raise ${name}'s rank: at max rank`,
    icon: 'plus' as const,
    isDisabled: rank >= max,
    onPress: () => onChange(rank + 1),
  },
});
