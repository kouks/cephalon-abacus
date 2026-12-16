import { Icon } from '../Icon/Icon';
import * as styles from './ErrorList.css';

export type ErrorListProps = {
  /** What went wrong, a sentence each. */
  readonly errors: readonly string[];
};

/** What went wrong, each by a warning mark, said as it comes: a dialog's foot note (ABA-370). */
export const ErrorList = ({ errors }: ErrorListProps) => (
  <div role="alert" className={styles.errors}>
    {errors.map((error) => (
      <p key={error} className={styles.error}>
        <Icon name="warning" />
        {error}
      </p>
    ))}
  </div>
);
