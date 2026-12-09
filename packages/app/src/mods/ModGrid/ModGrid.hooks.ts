import { capacityLabel, capacityUsed } from '../capacity';
import type { DroppedMod } from '../drag';
import { type Placed, problemsOf, type SlotKind } from '../problems';
import { type SlotId, slotIdOf, type SlotState } from '../slots';
import type { ModGridProps } from './ModGrid';

type Entry = SlotState & { readonly id: SlotId; readonly kind: SlotKind; readonly label: string };

/** A slot's handlers, each told which slot it is: a mod from another slot moves to it. */
const handlersOf = (id: SlotId, props: ModGridProps) => ({
  onPress: () => props.onPress(id),
  onDrop: ({ id: modId, rank, from }: DroppedMod) => {
    if (from === undefined) props.onDrop(id, modId, rank);
    else if (slotIdOf(from) !== id) props.onMove(slotIdOf(from), id);
  },
  onRemove: () => props.onRemove(id),
  ...(typeof id === 'number' && {
    onNudge: (by: number) => {
      if (props.slots[id + by] !== undefined) props.onMove(id, id + by);
    },
  }),
});

const entriesOf = ({ slots, arcane, exilus }: ModGridProps): readonly Entry[] => [
  ...slots.map((slot, index) => ({
    ...slot,
    id: index,
    kind: 'mod' as const,
    label: `Slot ${String(index + 1)}`,
  })),
  { ...arcane, id: 'arcane', kind: 'arcane', label: 'Arcane' },
  { ...exilus, id: 'exilus', kind: 'exilus', label: 'Exilus' },
];

/** Every slot with its problem and handlers, the side slots apart, the capacity used, and every problem. */
export const useModGrid = (props: ModGridProps) => {
  const { weapon, slots, exilus, forma } = props;
  const entries = entriesOf(props);
  const placed: readonly Placed[] = entries.map(({ kind, equipped }) => ({
    kind,
    mod: equipped?.mod,
  }));
  const problems = problemsOf(weapon, placed);
  const views = entries.map((entry, index) => ({
    ...entry,
    ...(problems[index] === undefined ? {} : { problem: problems[index] }),
    ...handlersOf(entry.id, props),
  }));
  const listed = views.flatMap(({ label, problem }) =>
    problem === undefined ? [] : [`${label}: ${problem}`],
  );
  const { used, total } = capacityUsed(weapon, [...slots, exilus]);
  return {
    mods: views.slice(0, slots.length),
    side: views.slice(slots.length),
    used,
    total,
    isOver: used > total,
    valueLabel: capacityLabel(used, total),
    forma: `${String(forma)} Forma`,
    problems: listed,
    problemCount: `${String(listed.length)} ${listed.length === 1 ? 'problem' : 'problems'}`,
  };
};
