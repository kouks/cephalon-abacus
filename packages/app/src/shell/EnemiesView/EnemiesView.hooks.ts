import { useId, useState } from 'react';

import type { EnemiesViewProps } from './EnemiesView';

/** The enemy picked, by its place in the fight: another run starts with none. */
const usePick = (of: unknown) => {
  const [pick, setPick] = useState<{ readonly of: unknown; readonly index: number }>();
  return {
    picked: pick !== undefined && pick.of === of ? pick.index : undefined,
    onPick: (index: number) => setPick({ of, index }),
  };
};

const everyWords = (words: string, hasWindow: boolean) =>
  [...(hasWindow ? ['The whole run'] : []), 'In the order they died', words].join(' · ');

/** The map and the table of every enemy, the one picked in both. */
export const useEnemiesView = ({ enemies, run, hasWindow = false }: EnemiesViewProps) => {
  const { layout, kinds, columns, rows } = enemies;
  const [layoutId, kindsId, everyId] = [useId(), useId(), useId()];
  const { picked, onPick } = usePick(enemies.of);
  return {
    layout: { headingId: layoutId, words: run && `${run}’s own, from its seed` },
    map: { layout, run: { ...enemies.run, onPick, ...(picked !== undefined && { picked }) } },
    kinds: { headingId: kindsId, table: kinds },
    every: {
      headingId: everyId,
      words: everyWords(enemies.words, hasWindow),
      table: {
        ...{ label: 'Every enemy', columns, rows, hasEveryRow: true },
        ...(picked !== undefined && { selected: String(picked) }),
        onSelect: (id: string) => onPick(Number(id)),
      },
    },
  };
};
