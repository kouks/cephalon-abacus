import { Icon } from '@/ui/Icon/Icon';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import { FactorTable } from '../FactorTable/FactorTable';
import { ShotInAll, type ShotInAllProps } from '../ShotInAll/ShotInAll';
import * as styles from './ShotBreakdown.css';
import { useShotBreakdown } from './ShotBreakdown.hooks';

export type ShotBreakdownProps = ShotInAllProps & {
  /** The result's warnings, as sentences. */
  readonly warnings?: readonly string[];
};

/**
 * Every factor of one shot: its pellets that landed alike as cards, the factors of the one picked
 * with the damage so far, the shot in all beside them, and the warnings at the foot.
 */
export const ShotBreakdown = (props: ShotBreakdownProps) => {
  const breakdown = useShotBreakdown(props);
  return (
    <div className={styles.breakdown}>
      <div className={styles.pellets}>
        <span className={styles.pelletsLabel} aria-hidden>
          {breakdown.pelletsLabel}
        </span>
        <SegmentedControl {...breakdown.groups} variant="cards" isFlush />
      </div>
      <div className={styles.chain}>
        {breakdown.factors !== undefined && <FactorTable {...breakdown.factors} />}
      </div>
      <div className={styles.aside}>
        <ShotInAll {...props} />
      </div>
      {breakdown.warnings.length > 0 && (
        <ul className={styles.warnings} aria-label="Warnings">
          {breakdown.warnings.map((warning) => (
            <li key={warning}>
              <span className={styles.warningIcon}>
                <Icon name="warning" />
              </span>
              {warning}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
