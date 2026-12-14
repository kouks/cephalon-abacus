import { Slider, SliderThumb, SliderTrack } from 'react-aria-components';

import type { Bar, BarTip } from '../series';
import { ShortNumber } from '../ShortNumber/ShortNumber';
import * as styles from './BarSeries.css';
import { useBarSeries } from './BarSeries.hooks';

export type BarSeriesProps = {
  /** What the bars are: "Damage". */
  readonly label: string;
  readonly bars: readonly Bar[];
  /** Where the plot starts, if not at 0: a histogram's fastest run, a window's start. */
  readonly start?: number;
  /** The fight's length in seconds, or where the plot ends. */
  readonly end: number;
  readonly selected?: string;
  /** Without it, the bars are a picture alone: the overview's. */
  readonly onSelect?: (id: string) => void;
};

/** What the bar under the pointer did, beside it, for the eye: the slider describes the picked one. */
const Tooltip = ({ tip, style }: { readonly tip: BarTip; readonly style: object }) => (
  <div className={styles.tip} style={style} aria-hidden>
    <span className={styles.tipTitle}>{tip.title}</span>
    {tip.heading !== undefined && <strong>{tip.heading}</strong>}
    <dl className={styles.tipRows}>
      {tip.rows.map(({ key, label, detail, value, color }) => (
        <div key={key} className={styles.tipRow}>
          <dt>
            {color !== undefined && (
              <span className={styles.tipSwatch} style={{ background: color }} />
            )}
            {label}
            {detail !== undefined && <span className={styles.tipDetail}> {detail}</span>}
          </dt>
          <dd>
            <ShortNumber>{value}</ShortNumber>
          </dd>
        </div>
      ))}
      {tip.notes.map(({ key, label, value }) => (
        <div key={key} className={`${styles.tipRow} ${styles.tipNote}`}>
          <dt>{label}</dt>
          <dd>
            <ShortNumber>{value}</ShortNumber>
          </dd>
        </div>
      ))}
    </dl>
    {tip.hint !== undefined && <span className={styles.tipDetail}>{tip.hint}</span>}
  </div>
);

/**
 * Bars over time, each stacked by its parts (crit tiers, DoT), and one to pick: a click picks the
 * bar under it, and the plot is one slider, its arrow keys moving between bars. One target, as bars
 * side by side are too narrow to be a target each. The bar under the pointer shows its tooltip.
 */
export const BarSeries = (props: BarSeriesProps) => {
  const { plot, slider, thumb, description, bars, tooltip } = useBarSeries(props);
  return (
    <div className={slider === undefined ? styles.still : styles.plot} {...plot}>
      <div className={styles.plot} aria-hidden>
        {bars.map((bar) => (
          <span key={bar.id} className={styles.bar} style={bar.style}>
            {bar.segments.map((segment) => (
              <span
                key={segment.key}
                className={segment.isHatched ? styles.hatched : styles.segment}
                style={segment.style}
              />
            ))}
          </span>
        ))}
      </div>
      {slider !== undefined && (
        <Slider className={styles.plot} {...slider}>
          <SliderTrack className={styles.track}>
            <SliderThumb {...thumb} />
          </SliderTrack>
        </Slider>
      )}
      {slider !== undefined && (
        <span id={description.id} hidden>
          {description.text}
        </span>
      )}
      {tooltip !== undefined && <Tooltip {...tooltip} />}
    </div>
  );
};
