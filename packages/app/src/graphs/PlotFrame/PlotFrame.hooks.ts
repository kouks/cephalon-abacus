import { isIn, placeIn, widthIn } from '../time';
import type { PlotFrameProps } from './PlotFrame';
import * as styles from './PlotFrame.css';

/** Each mark's place, of those in what the plot shows: a line at a moment, a band over a stretch, the range's own. */
export const usePlotFrame = (props: PlotFrameProps) => ({
  marks: (props.marks ?? [])
    .filter(({ t, until }) => isIn(t, until, props))
    .map(({ id, t, until, isRange = false }) => ({
      id,
      className: isRange ? styles.range : until === undefined ? styles.line : styles.band,
      style: {
        left: placeIn(t, props),
        ...(until !== undefined && { width: widthIn(t, until, props) }),
      },
    })),
});
