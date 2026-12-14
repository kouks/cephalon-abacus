import { useId } from 'react';

import { formatDamage, formatShare, formatStat } from '@/format/numbers';
import { pelletsIn } from '@/sample/shots';

import { buffsOf, extraRows, firedRows, setOffRows } from '../shot';
import type { ShotInAllProps } from './ShotInAll';

/** The shot in all: its damage, by type, what it set off, the enemy and buffs as it fired, its extra hits. */
export const useShotInAll = ({ pellets, extras = [], nameOf, summary }: ShotInAllProps) => {
  const count = pelletsIn(pellets);
  return {
    asideId: useId(),
    total: formatDamage(summary.total),
    words: `damage · ${formatStat(count)} ${count === 1 ? 'pellet' : 'pellets'}`,
    types: summary.types.map((type) => ({
      ...type,
      amount: formatDamage(type.amount),
      share: formatShare(type.value),
    })),
    setOff: setOffRows(pellets, nameOf),
    fired: firedRows(pellets, nameOf),
    buffs: buffsOf(pellets),
    extras: extraRows(extras),
  };
};
