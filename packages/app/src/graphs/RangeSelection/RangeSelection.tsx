import type { ReactNode } from 'react';
import { Slider, SliderThumb, SliderTrack } from 'react-aria-components';

import type { Range } from '../time';
import * as styles from './RangeSelection.css';
import { useRangeSelection } from './RangeSelection.hooks';

export type RangeSelectionProps = {
  /** What the range picks: "Time range". */
  readonly label: string;
  /** The fight's length in seconds. */
  readonly end: number;
  /** None is the whole fight. */
  readonly range?: Range;
  readonly onChange: (range: Range | undefined) => void;
  /** The graph it lies over, which a drag across picks from. */
  readonly children: ReactNode;
};

/**
 * A stretch of the fight to look at: dragged across the graph, or its start and end set by the
 * arrow keys. Each graph shows it as a band, through its `marks`.
 */
export const RangeSelection = (props: RangeSelectionProps) => {
  const { area, slider, thumbs } = useRangeSelection(props);
  return (
    <div className={styles.area} {...area}>
      {props.children}
      <Slider className={styles.overlay} {...slider}>
        <SliderTrack className={styles.track}>
          {thumbs.map((thumb) => (
            <SliderThumb key={thumb.index} {...thumb} />
          ))}
        </SliderTrack>
      </Slider>
    </div>
  );
};
