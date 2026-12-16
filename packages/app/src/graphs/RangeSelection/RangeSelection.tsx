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
  /**
   * Whether its edges are a slider, as they are unless it says otherwise: where it lies over several
   * graphs, one has them, so the keyboard meets them once.
   */
  readonly hasEdges?: boolean;
  /** The graph it lies over, which a drag across picks from. */
  readonly children: ReactNode;
};

/**
 * A stretch of the fight to look at: dragged across the graph, moved by a drag inside it, or an
 * edge dragged by its handle or set by the arrow keys. It frames the stretch and shades the rest.
 */
export const RangeSelection = (props: RangeSelectionProps) => {
  const { area, shown, slider, thumbs } = useRangeSelection(props);
  return (
    <div className={styles.area} {...area}>
      {props.children}
      {props.hasEdges !== false && (
        <>
          <span className={styles.shade} style={shown.before} aria-hidden />
          <span className={styles.shade} style={shown.after} aria-hidden />
          <span className={styles.frame} style={shown.frame} aria-hidden />
          <Slider className={styles.overlay} {...slider}>
            <SliderTrack className={styles.track}>
              {thumbs.map((thumb) => (
                <SliderThumb key={thumb.index} {...thumb} />
              ))}
            </SliderTrack>
          </Slider>
        </>
      )}
    </div>
  );
};
