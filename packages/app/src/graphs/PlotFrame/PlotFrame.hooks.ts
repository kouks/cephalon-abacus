import { leftOf, widthOf } from '../time';
import type { PlotFrameProps } from './PlotFrame';
import * as styles from './PlotFrame.css';

/** Each mark's place: a line at a moment, a band over a stretch, the range's own. */
export const usePlotFrame = ({ marks = [], end }: PlotFrameProps) => ({
  marks: marks.map(({ id, t, until, isRange = false }) => ({
    id,
    className: isRange ? styles.range : until === undefined ? styles.line : styles.band,
    style: {
      left: leftOf(t, end),
      ...(until !== undefined && { width: widthOf(t, until, end) }),
    },
  })),
});
