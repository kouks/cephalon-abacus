import { Slider, SliderThumb, SliderTrack } from 'react-aria-components';

import type { Bar } from '../series';
import * as styles from './BarSeries.css';
import { useBarSeries } from './BarSeries.hooks';

export type BarSeriesProps = {
  /** What the bars are: "Damage". */
  readonly label: string;
  readonly bars: readonly Bar[];
  /** Where the plot starts, if not at 0: a histogram's fastest run. */
  readonly start?: number;
  /** The fight's length in seconds, or where the plot ends. */
  readonly end: number;
  readonly selected?: string;
  readonly onSelect: (id: string) => void;
};

/**
 * Bars over time, each stacked by its parts (crit tiers, DoT), and one to pick: a click picks the
 * bar under it, and the plot is one slider, its arrow keys moving between bars. One target, as bars
 * side by side are too narrow to be a target each.
 */
export const BarSeries = (props: BarSeriesProps) => {
  const { plot, slider, thumb, description, bars } = useBarSeries(props);
  return (
    <div className={styles.plot} {...plot}>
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
      <Slider className={styles.plot} {...slider}>
        <SliderTrack className={styles.track}>
          <SliderThumb {...thumb} />
        </SliderTrack>
      </Slider>
      <span id={description.id} hidden>
        {description.text}
      </span>
    </div>
  );
};
