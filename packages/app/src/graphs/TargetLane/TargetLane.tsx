import type { Role } from '@abacus/data/schema/enemy';

import { RoleMark } from '@/target/RoleMark/RoleMark';
import { subhead } from '@/ui/Band.css';

import type { Mark } from '../events';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './TargetLane.css';
import { useTargetLane } from './TargetLane.hooks';

export type TargetLaneProps = {
  /** "13 targeted · 5 died of splash". */
  readonly summary: string;
  /** Each stretch an enemy was the target for. */
  readonly stretches: readonly {
    readonly id: string;
    readonly t: number;
    readonly until: number;
    /** "Lancer 3". */
    readonly name: string;
    readonly role: Role;
  }[];
  readonly start?: number;
  readonly end: number;
  readonly marks?: readonly Mark[];
};

/** Who was a group's target when: a box for each stretch, with its mark and name where they fit. */
export const TargetLane = (props: TargetLaneProps) => {
  const { summary, frame, boxes } = useTargetLane(props);
  return (
    <PlotFrame
      label={
        <>
          <span className={subhead}>Targets</span>
          <span>{summary}</span>
        </>
      }
      size="lane"
      {...frame}
    >
      <div role="img" aria-label={`Targets: ${summary}`} className={styles.lane}>
        {boxes.map(({ id, name, role, title, style }) => (
          <span key={id} className={styles.box} style={style} title={title}>
            <span className={styles.start} />
            <RoleMark role={role} />
            <span className={styles.name}>{name}</span>
          </span>
        ))}
      </div>
    </PlotFrame>
  );
};
