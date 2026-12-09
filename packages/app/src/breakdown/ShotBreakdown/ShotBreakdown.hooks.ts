import { useId } from 'react';

import { formatDamage } from '@/format/numbers';

import {
  buffWords,
  dotRows,
  extraRows,
  pelletRows,
  procRows,
  stateWords,
  totalOf,
  typeRows,
} from '../shot';
import type { ShotBreakdownProps } from './ShotBreakdown';

type Table = { caption: string; columns: readonly string[]; rows: readonly (readonly string[])[] };

const filled = (tables: readonly Table[]) => tables.filter(({ rows }) => rows.length > 0);

/** The shot's numbers, a table for each part of it that has any. */
export const useShotBreakdown = ({
  pellets,
  extras = [],
  nameOf,
  warnings = [],
}: ShotBreakdownProps) => {
  const first = pellets[0];
  const count = `${String(pellets.length)} ${pellets.length === 1 ? 'pellet' : 'pellets'}`;
  return {
    headingId: useId(),
    total: formatDamage(pellets.reduce((sum, hit) => sum + totalOf(hit), 0)),
    state: [count, ...stateWords(pellets, nameOf)].join(' · '),
    buffs: buffWords(pellets),
    before: filled([
      {
        caption: 'Pellets',
        columns: ['Landed', 'Pellets', 'Each', 'Total'],
        rows: pelletRows(pellets),
      },
      {
        caption: 'Damage types',
        columns: ['Type', 'Damage', 'Share'],
        rows: typeRows(pellets, nameOf),
      },
    ]),
    factors: first && { caption: 'Factors of its first pellet', factors: first.factors },
    after: filled([
      { caption: 'Procs', columns: ['Status', 'Procs'], rows: procRows(pellets, nameOf) },
      {
        caption: 'DoTs',
        columns: ['Status', 'Crit tier', 'Chance', 'Tick', 'Ticks'],
        rows: dotRows(pellets, nameOf),
      },
      { caption: 'Extra hits', columns: ['From', 'Damage'], rows: extraRows(extras) },
    ]),
    warnings,
  };
};
