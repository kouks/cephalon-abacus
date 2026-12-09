import type { Weapon } from '@abacus/data/schema/weapon';
import { Label, Meter } from 'react-aria-components';

import { Button } from '@/ui/Button/Button';
import { Popover } from '@/ui/Popover/Popover';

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
  /** How many slots are polarized. */
  readonly forma: number;
  readonly onPress: (slot: SlotId) => void;
  readonly onDrop: (slot: SlotId, modId: string, rank: number | undefined) => void;
  readonly onRemove: (slot: SlotId) => void;
  /** A mod dragged from one slot to another, or moved by Alt and an arrow: move it, or swap the two. */
  readonly onMove: (from: SlotId, to: SlotId) => void;
};

type Grid = ReturnType<typeof useModGrid>;

const Capacity = (grid: Grid) => (
  <Meter
    className={styles.meter}
    value={grid.used}
    maxValue={grid.total}
    valueLabel={grid.valueLabel}
  >
    {({ percentage }) => (
      <>
        <span className={styles.meterHead}>
          <Label>Capacity</Label>
          <span className={grid.isOver ? styles.over : styles.value}>{grid.valueLabel}</span>
          <span className={styles.forma}>{grid.forma}</span>
        </span>
        <span className={styles.track}>
          <span
            className={grid.isOver ? styles.fillOver : styles.fill}
            style={{ width: `${String(percentage)}%` }}
          />
        </span>
      </>
    )}
  </Meter>
);

const Problems = (grid: Grid) =>
  grid.problems.length > 0 && (
    <Popover
      label="Problems"
      trigger={
        <Button variant="secondary" icon="warning">
          {grid.problemCount}
        </Button>
      }
    >
      <ul className={styles.problems}>
        {grid.problems.map((problem) => (
          <li key={problem}>{problem}</li>
        ))}
      </ul>
    </Popover>
  );

/**
 * A weapon's mods as the game lays them out: 8 slots, the arcane and exilus beside them, and the
 * capacity they use of what it has. Each slot says why a mod is wrong in it, and a button lists
 * every such problem.
 */
export const ModGrid = (props: ModGridProps) => {
  const grid = useModGrid(props);
  return (
    <div className={styles.grid}>
      <div className={styles.slots}>
        {grid.mods.map((slot) => (
          <ModSlot key={slot.label} {...slot} />
        ))}
      </div>
      <div className={styles.side}>
        {grid.side.map((slot) => (
          <ModSlot key={slot.label} {...slot} />
        ))}
      </div>
      <div className={styles.foot}>
        <Capacity {...grid} />
        <Problems {...grid} />
      </div>
    </div>
  );
};
