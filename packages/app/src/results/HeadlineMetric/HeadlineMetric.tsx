import { assignInlineVars } from '@vanilla-extract/dynamic';
import { Button } from 'react-aria-components';

import { hidden } from '@/ui/Control.css';
import { Tooltip } from '@/ui/Tooltip/Tooltip';

import * as styles from './HeadlineMetric.css';
import { useHeadlineMetric } from './HeadlineMetric.hooks';

export type HeadlineMetricProps = {
  readonly label: string;
  /** Absent: not known yet, shown as a dash. */
  readonly value?: number;
  readonly unit: 'damage' | 'seconds';
  /** Where the middle 80% of the Monte Carlo runs came out, the value their median. */
  readonly spread?: { readonly p10: number; readonly p90: number; readonly runs: number };
  /** In a comparison: the change against the baseline, a fraction, and the baseline's name. */
  readonly change?: { readonly by: number; readonly baseline: string };
  /** On the strip's line, after it: "98% kill", "Waits for Run". */
  readonly note?: string;
  /** Folded, as the results are once stuck on scroll: no strip or note (ABA-476). */
  readonly isFolded?: boolean;
};

type View = ReturnType<typeof useHeadlineMetric>;

type StripProps = { readonly strip: NonNullable<View['strip']>; readonly view: View };

/** p10, a track with the median's bead on it, and p90; the tooltip has them in full. */
const Strip = ({ strip, view }: StripProps) => (
  <Tooltip
    content={
      <>
        <span className={styles.tipTitle}>{strip.title}</span>
        {strip.range}
      </>
    }
    isOpen={view.isOpen}
    onOpenChange={view.handleOpenChange}
  >
    <Button className={styles.strip} onPress={view.handlePress}>
      <span>{strip.low}</span>
      <span className={hidden}> to </span>
      <span className={styles.track} aria-hidden>
        <span className={styles.bead} style={assignInlineVars({ [styles.at]: strip.at })} />
      </span>
      <span>{strip.high}</span>
      <span className={hidden}>{strip.heard}</span>
    </Button>
  </Tooltip>
);

/** One number of a build's headline, as the game shows it, with its strip, its change or a note. */
export const HeadlineMetric = (props: HeadlineMetricProps) => {
  const view = useHeadlineMetric(props);
  return (
    <div className={styles.metric}>
      <dt className={styles.label}>{props.label}</dt>
      <dd className={styles.value}>{view.value}</dd>
      {view.change !== undefined && <dd className={styles.change}>{view.change}</dd>}
      {props.isFolded !== true && (view.strip !== undefined || props.note !== undefined) && (
        <dd className={styles.line}>
          {view.strip !== undefined && <Strip strip={view.strip} view={view} />}
          {props.note}
        </dd>
      )}
    </div>
  );
};
