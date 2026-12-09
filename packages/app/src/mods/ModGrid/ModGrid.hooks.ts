import { capacityLabel, capacityUsed } from '../capacity';
import { type Placed, problemsOf, type SlotKind } from '../problems';
import type { SlotId, SlotState } from '../slots';
import type { ModGridProps } from './ModGrid';

type Entry = SlotState & { readonly id: SlotId; readonly kind: SlotKind; readonly label: string };

/** Every slot with its problem and handlers, the side slots apart, and the capacity used. */
export const useModGrid = (props: ModGridProps) => {
  const { weapon, slots, exilus, arcane, forma, onPress, onDrop, onRemove } = props;
  const entries: readonly Entry[] = [
    ...slots.map((slot, index) => ({
      ...slot,
      id: index,
      kind: 'mod' as const,
      label: `Slot ${String(index + 1)}`,
    })),
    { ...arcane, id: 'arcane', kind: 'arcane', label: 'Arcane' },
    { ...exilus, id: 'exilus', kind: 'exilus', label: 'Exilus' },
  ];
  const placed: readonly Placed[] = entries.map(({ kind, equipped }) => ({
    kind,
    mod: equipped?.mod,
  }));
  const problems = problemsOf(weapon, placed);
  const views = entries.map(({ id, ...entry }, index) => ({
    ...entry,
    ...(problems[index] === undefined ? {} : { problem: problems[index] }),
    onPress: () => onPress(id),
    onDrop: (modId: string, rank: number | undefined) => onDrop(id, modId, rank),
    onRemove: () => onRemove(id),
  }));
  const { used, total } = capacityUsed(weapon, [...slots, exilus]);
  return {
    mods: views.slice(0, slots.length),
    side: views.slice(slots.length),
    used,
    total,
    isOver: used > total,
    valueLabel: capacityLabel(used, total),
    forma: `${String(forma)} Forma`,
  };
};
