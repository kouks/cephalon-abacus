import { FactorTable } from '@/breakdown/FactorTable/FactorTable';
import { Loading } from '@/ui/Loading/Loading';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import type { showcaseShotOf } from '../showcase';
import { frame } from '../Page.css';
import * as styles from './ShotShowcase.css';
import { useShotShowcase } from './ShotShowcase.hooks';

export type ShotShowcaseProps = {
  /** The shot, once the library that names its parts is in. */
  readonly shot: ReturnType<typeof showcaseShotOf> | undefined;
};

/** One shot of a real run: its pellets that landed alike as cards, and the factors of the one picked. */
export const ShotShowcase = (props: ShotShowcaseProps) => {
  const showcase = useShotShowcase(props);
  if (showcase === undefined) {
    return (
      <div className={`${frame} ${styles.waiting}`}>
        <Loading label="Loading the library" lines={6} />
      </div>
    );
  }
  return (
    <div className={frame}>
      <div className={styles.head}>
        <strong className={styles.title}>{showcase.title}</strong>
        <span className={styles.where}>{showcase.where}</span>
        <span className={styles.damage}>
          <strong className={styles.title}>{showcase.damage}</strong> damage
        </span>
      </div>
      <div className={styles.pellets}>
        <SegmentedControl {...showcase.groups} variant="cards" isFlush />
      </div>
      <div className={styles.chain}>
        {showcase.factors !== undefined && <FactorTable {...showcase.factors} />}
      </div>
    </div>
  );
};
