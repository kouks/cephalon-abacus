import type { ReactNode } from 'react';
import { Label, Meter } from 'react-aria-components';

import { Button } from '@/ui/Button/Button';
import { Popover } from '@/ui/Popover/Popover';

import type { GridSlots } from '../grid';
import * as styles from './ModCapacity.css';
import { useModCapacity } from './ModCapacity.hooks';

export type ModCapacityProps = GridSlots & {
  /** How many slots are polarized. */
  readonly forma: number;
  /** What a named stance adds to the capacity: `STANCE_CAPACITY`. */
  readonly bonus?: number;
  /** Buttons at the line's end, after the Forma: Add riven. */
  readonly children?: ReactNode;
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
        <Label>Capacity</Label>
        <span className={grid.isOver ? styles.over : styles.value}>{grid.valueLabel}</span>
        <span className={styles.track}>
          <span
            className={grid.isOver ? styles.fillOver : styles.fill}
            style={{ width: `${String(percentage)}%` }}
          />
        </span>
        <span className={styles.forma}>{grid.forma}</span>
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

/**
 * The capacity a weapon's mods use of what it has, its Forma, a button listing every problem, and
 * what else goes at the line's end.
 */
export const ModCapacity = (props: ModCapacityProps) => {
  const capacity = useModCapacity(props);
  return (
    <div className={styles.capacity}>
      <CapacityMeter {...capacity} />
      <Problems {...capacity} />
      {props.children}
    </div>
  );
};
