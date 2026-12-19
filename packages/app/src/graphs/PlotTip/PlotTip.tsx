import type { BarTip } from '../series';
import { ShortNumber } from '../ShortNumber/ShortNumber';
import { placeIn, type Shown } from '../time';
import * as styles from './PlotTip.css';

export type PlotTipProps = Required<Shown> & {
  readonly tip: BarTip;
  /** The moment it is beside, in seconds. */
  readonly t: number;
};

const sideOf = (t: number, shown: Required<Shown>) => {
  const at = placeIn(t, shown);
  return t - shown.start > (shown.end - shown.start) / 2
    ? { right: `calc(100% - ${at} + 8px)` }
    : { left: `calc(${at} + 8px)` };
};

/**
 * What a bar or a mark is, beside it, for the eye: the slider over them describes the picked one. It
 * opens toward the plot's middle, so it stays inside it.
 */
export const PlotTip = ({ tip, t, start, end }: PlotTipProps) => (
  <div className={styles.tip} style={sideOf(t, { start, end })} aria-hidden>
    <span className={styles.title}>{tip.title}</span>
    {tip.heading !== undefined && <strong>{tip.heading}</strong>}
    <dl className={styles.rows}>
      {tip.rows.map(({ key, label, detail, value, color }) => (
        <div key={key} className={styles.row}>
          <dt>
            {color !== undefined && (
              <span className={styles.swatch} style={{ background: color }} />
            )}
            {label}
            {detail !== undefined && <span className={styles.detail}> {detail}</span>}
          </dt>
          <dd>
            <ShortNumber>{value}</ShortNumber>
          </dd>
        </div>
      ))}
      {tip.notes.map(({ key, label, value }) => (
        <div key={key} className={`${styles.row} ${styles.note}`}>
          <dt>{label}</dt>
          <dd>
            <ShortNumber>{value}</ShortNumber>
          </dd>
        </div>
      ))}
    </dl>
    {tip.hint !== undefined && <span className={styles.detail}>{tip.hint}</span>}
  </div>
);
