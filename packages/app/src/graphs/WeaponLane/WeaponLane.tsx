import type { Mark } from '../events';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './WeaponLane.css';
import { useWeaponLane } from './WeaponLane.hooks';

type Stretch = { readonly id: string; readonly t: number; readonly until: number };

export type WeaponLaneProps = {
  /** The weapon's name: "Felarx". */
  readonly label: string;
  /** What a shot is called: "shot", or a melee weapon's "swing" (ABA-384). */
  readonly shot: string;
  /** Each magazine, and when each of its shots fired. */
  readonly magazines: readonly (Stretch & {
    readonly label: string;
    readonly shots: readonly number[];
  })[];
  /** "Reload · 3.7 s". */
  readonly reloads: readonly (Stretch & { readonly label: string })[];
  /** The stretches in the Incarnon form. */
  readonly forms: readonly Stretch[];
  readonly start?: number;
  readonly end: number;
  readonly marks?: readonly Mark[];
};

/** The weapon over time: each magazine a box with a tick for each shot, the reloads between, and its Incarnon form. */
export const WeaponLane = (props: WeaponLaneProps) => {
  const lane = useWeaponLane(props);
  return (
    <PlotFrame
      label={props.label}
      size="lane"
      start={lane.start}
      end={props.end}
      {...(props.marks && { marks: props.marks })}
    >
      <div role="img" aria-label={lane.summary} className={styles.lane}>
        {lane.forms.map(({ id, style }) => (
          <span key={id} className={styles.form} style={style} />
        ))}
        {lane.reloads.map(({ id, label, style }) => (
          <span key={id} className={styles.reload} style={style}>
            {label}
          </span>
        ))}
        {lane.magazines.map(({ id, label, style, ticks }) => (
          <span key={id} className={styles.magazine} style={style}>
            <span className={styles.name}>{label}</span>
            {ticks.map((left, index) => (
              <span key={index} className={styles.tick} style={{ left }} />
            ))}
          </span>
        ))}
      </div>
    </PlotFrame>
  );
};
