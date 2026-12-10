import { Label, Meter } from 'react-aria-components';

import { Button } from '@/ui/Button/Button';
import { Popover } from '@/ui/Popover/Popover';

import type { GridSlots } from '../grid';
import * as styles from './ModCapacity.css';
import { useModCapacity } from './ModCapacity.hooks';

export type ModCapacityProps = GridSlots & {
  /** How many slots are polarized. */
  readonly forma: number;
};

type Capacity = ReturnType<typeof useModCapacity>;

const CapacityMeter = (grid: Capacity) => (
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

const Problems = (grid: Capacity) =>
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

/** The capacity a weapon's mods use of what it has, its Forma, and a button listing every problem. */
export const ModCapacity = (props: ModCapacityProps) => {
  const capacity = useModCapacity(props);
  return (
    <div className={styles.capacity}>
      <CapacityMeter {...capacity} />
      <Problems {...capacity} />
    </div>
  );
};
