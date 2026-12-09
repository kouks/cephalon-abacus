import { useId } from 'react';

import { formatDamage, formatSeconds, formatShare } from '@/format/numbers';

import type { TickBreakdownProps } from './TickBreakdown';

/** The tick's total, when and where it landed, its seed, and its stacks. */
export const useTickBreakdown = ({ tick, nameOf }: TickBreakdownProps) => {
  const { t, layer, share, seed, damage, stacks } = tick;
  return {
    headingId: useId(),
    total: formatDamage(damage * share),
    state: [
      `At ${formatSeconds(t)}`,
      `On ${nameOf(layer)}`,
      `Seed ${formatDamage(seed)}`,
      ...(share < 1 ? [`${formatShare(share)} of a tick`] : []),
    ].join(' · '),
    stacks: {
      caption: 'Stacks',
      columns: ['Stack', 'Share', 'Seed'],
      rows: stacks.map((stack, index) => [
        String(index + 1),
        formatShare(stack.share),
        formatDamage(stack.seed),
      ]),
    },
  };
};
