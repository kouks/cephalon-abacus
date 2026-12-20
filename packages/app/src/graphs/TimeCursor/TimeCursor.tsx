import type { ReactNode } from 'react';
import { Slider, SliderThumb, SliderTrack } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';
import { RoleMark, type RoleMarkProps } from '@/target/RoleMark/RoleMark';

import { ShortNumber } from '../ShortNumber/ShortNumber';
import * as styles from './TimeCursor.css';
import { useTimeCursor } from './TimeCursor.hooks';

/** Every row at a moment, in sections: the weapon, the buffs, the statuses, the layers. */
type Reading = {
  /** "At 10.9 s". */
  readonly title: string;
  readonly sections: readonly {
    readonly id: string;
    readonly rows: readonly {
      readonly key: string;
      readonly label: string;
      readonly value: string;
      readonly color?: string;
      /** The enemy its value names, by its role's mark. */
      readonly foe?: RoleMarkProps;
    }[];
  }[];
};

export type TimeCursorProps = {
  readonly start?: number;
  readonly end: number;
  /** What every row says at a moment. */
  readonly readingAt: (t: number) => Reading;
  /** The rows it reads across, each a PlotFrame. */
  readonly children: ReactNode;
};

/** The reading at the cursor, beside it, for the eye: the slider describes it in words. */
const Tip = ({ reading, style }: { readonly reading: Reading; readonly style: object }) => (
  <div className={styles.tip} style={style} aria-hidden>
    <strong>{reading.title}</strong>
    {reading.sections.map(({ id, rows }) => (
      <dl key={id} className={styles.section}>
        {rows.map(({ key, label, value, color, foe }) => (
          <div key={key} className={styles.row}>
            <dt>
              {color !== undefined && (
                <span className={styles.swatch} style={{ background: color }} />
              )}
              {foe !== undefined && (
                <span className={styles.role}>
                  <RoleMark {...foe} />
                </span>
              )}
              <DamageText>{label}</DamageText>
            </dt>
            <dd>
              <ShortNumber>{value}</ShortNumber>
            </dd>
          </div>
        ))}
      </dl>
    ))}
  </div>
);

/**
 * A line across the rows at a moment, which follows the pointer, or the arrow keys as a slider,
 * and a tooltip of what every row says then.
 */
export const TimeCursor = (props: TimeCursorProps) => {
  const { area, plot, slider, thumb, description, tip } = useTimeCursor(props);
  return (
    <div className={styles.area} data-tutorial="lanes" {...area}>
      {props.children}
      <div className={styles.overlay}>
        <div ref={plot} className={styles.plot}>
          <Slider className={styles.slider} {...slider}>
            <SliderTrack className={styles.track}>
              <SliderThumb {...thumb} />
            </SliderTrack>
          </Slider>
          {tip && <Tip {...tip} />}
        </div>
      </div>
      <span id={description.id} hidden>
        {description.text}
      </span>
    </div>
  );
};
