import { Label, ProgressBar } from 'react-aria-components';

import * as control from '../Control.css';
import * as styles from './Progress.css';
import { useProgress } from './Progress.hooks';

export type ProgressProps = {
  /** What is under way: "Monte Carlo runs". */
  readonly label: string;
  /** How many are done; absent while that is unknown. */
  readonly value?: number;
  readonly maxValue: number;
};

/** How far a long task has got: the runs of a Monte Carlo fight. */
export const Progress = (props: ProgressProps) => {
  const { bar } = useProgress(props);
  return (
    <ProgressBar className={styles.progress} {...bar}>
      {({ percentage, valueText }) => (
        <>
          <Label className={control.label}>{props.label}</Label>
          <span className={styles.value}>{valueText}</span>
          <div className={styles.track}>
            <div className={styles.fill} style={{ width: `${percentage ?? 0}%` }} />
          </div>
        </>
      )}
    </ProgressBar>
  );
};
