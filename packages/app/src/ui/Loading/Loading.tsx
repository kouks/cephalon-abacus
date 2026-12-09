import * as control from '../Control.css';
import * as styles from './Loading.css';

export type LoadingProps = {
  /** What is being worked out, which a screen reader hears: "Working out the damage". */
  readonly label: string;
  /** How many lines of numbers to stand in for. */
  readonly lines?: number;
};

const WIDTHS = ['90%', '75%', '82%', '60%', '70%'];

/** Where results will be, while the engine works them out. */
export const Loading = ({ label, lines = 3 }: LoadingProps) => (
  <div className={styles.loading} role="status">
    <span className={control.hidden}>{label}</span>
    {Array.from({ length: lines + 1 }, (_, index) => (
      <div
        key={index}
        className={styles.bar}
        style={index > 0 ? { width: WIDTHS[index % WIDTHS.length] } : undefined}
        aria-hidden="true"
      />
    ))}
  </div>
);
