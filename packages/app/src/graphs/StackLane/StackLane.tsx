import type { Step } from '@abacus/engine';

import { DamageText } from '@/damage/DamageText/DamageText';

import type { Mark } from '../events';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './StackLane.css';
import { useStackLane } from './StackLane.hooks';

export type StackLaneProps = {
  /** The status: "Bleed". */
  readonly label: string;
  /** "13 procs · average 3.9". */
  readonly detail: string;
  readonly color: string;
  /** The top of its scale: the most stacks it had. */
  readonly most: number;
  readonly steps: readonly Step[];
  /** Where procs landed, and how many at once. */
  readonly procs: readonly { readonly t: number; readonly count: number }[];
  readonly start?: number;
  readonly end: number;
  readonly marks?: readonly Mark[];
};

const Title = ({ label, detail }: { readonly label: string; readonly detail: string }) => (
  <span className={styles.title}>
    <span className={styles.name}>
      <DamageText>{label}</DamageText>
    </span>
    {detail}
  </span>
);

/**
 * A status on the enemy over time: its stacks as steps with their count, a mark where procs land,
 * those too close to read folded into one with their sum (ABA-473), and its uptime.
 */
export const StackLane = (props: StackLaneProps) => {
  const lane = useStackLane(props);
  return (
    <PlotFrame
      label={<Title label={props.label} detail={props.detail} />}
      side={lane.uptime}
      size="steps"
      start={lane.start}
      end={props.end}
      {...(props.marks && { marks: props.marks })}
    >
      <div ref={lane.ref} role="img" aria-label={lane.summary} className={styles.lane}>
        <svg className={styles.svg} viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={lane.area} fill={props.color} fillOpacity={0.25} />
          <path
            d={lane.line}
            fill="none"
            stroke={props.color}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {lane.counts.map(({ key, text, style }) => (
          <span key={key} className={styles.count} style={style}>
            {text}
          </span>
        ))}
        {lane.procs.map(({ key, text, style }) => (
          <span key={key} className={styles.proc} style={{ ...style, color: props.color }}>
            ▾{text}
          </span>
        ))}
      </div>
    </PlotFrame>
  );
};
