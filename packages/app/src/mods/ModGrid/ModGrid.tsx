import type { Polarity } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { ModSlot } from '../ModSlot/ModSlot';
import type { SlotId, SlotState } from '../slots';
import * as styles from './ModGrid.css';
import { useModGrid } from './ModGrid.hooks';

export type ModGridProps = {
  readonly weapon: Weapon;
  /** Its 8 mod slots. */
  readonly slots: readonly SlotState[];
  readonly exilus: SlotState;
  readonly arcane: SlotState;
  readonly onPress: (slot: SlotId) => void;
  readonly onDrop: (slot: SlotId, modId: string, rank: number | undefined) => void;
  readonly onRemove: (slot: SlotId) => void;
  /** A mod dragged from one slot to another, or moved by Alt and an arrow: move it, or swap the two. */
  readonly onMove: (from: SlotId, to: SlotId) => void;
  /** A slot's mod at another rank, by its card's − and +, or those keys. */
  readonly onRank: (slot: SlotId, rank: number) => void;
  /** A polarity Forma gives a slot; the arcane has none. Absent: polarities can't change. */
  readonly onPolarize?: (slot: SlotId, polarity: Polarity | 'none') => void;
};

/**
 * A weapon's mods as the game lays them out: 8 slots, the arcane and exilus beside them. Each slot
 * says why a mod is wrong in it; ModCapacity meters them and lists every problem.
 */
export const ModGrid = (props: ModGridProps) => {
  const grid = useModGrid(props);
  return (
    <div className={styles.grid}>
      <div className={styles.slots} data-tutorial="mods">
        {grid.mods.map((slot) => (
          <ModSlot key={slot.label} {...slot} />
        ))}
      </div>
      <div className={styles.side}>
        {grid.side.map((slot) => (
          <ModSlot key={slot.label} {...slot} />
        ))}
      </div>
    </div>
  );
};
