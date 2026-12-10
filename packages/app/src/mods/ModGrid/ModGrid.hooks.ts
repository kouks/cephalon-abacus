import type { Polarity } from '@abacus/data/schema/module';

import type { DroppedMod } from '../drag';
import { entriesOf, problemsIn } from '../grid';
import { type SlotId, slotIdOf } from '../slots';
import type { ModGridProps } from './ModGrid';

/** A slot's handlers, each told which slot it is: a mod from another slot moves to it. */
const handlersOf = (id: SlotId, props: ModGridProps) => ({
  onPress: () => props.onPress(id),
  onDrop: ({ id: modId, rank, from }: DroppedMod) => {
    if (from === undefined) props.onDrop(id, modId, rank);
    else if (slotIdOf(from) !== id) props.onMove(slotIdOf(from), id);
  },
  onRemove: () => props.onRemove(id),
  onRankChange: (rank: number) => props.onRank(id, rank),
  ...(id !== 'arcane' &&
    props.onPolarize !== undefined && {
      onPolarize: (polarity: Polarity | 'none') => props.onPolarize?.(id, polarity),
    }),
  ...(typeof id === 'number' && {
    onNudge: (by: number) => {
      if (props.slots[id + by] !== undefined) props.onMove(id, id + by);
    },
  }),
});

/** Every slot with its problem and handlers, the side slots apart. */
export const useModGrid = (props: ModGridProps) => {
  const entries = entriesOf(props);
  const problems = problemsIn(props.weapon, entries);
  const views = entries.map((entry, index) => ({
    ...entry,
    ...(problems[index] === undefined ? {} : { problem: problems[index] }),
    ...handlersOf(entry.id, props),
  }));
  return { mods: views.slice(0, props.slots.length), side: views.slice(props.slots.length) };
};
