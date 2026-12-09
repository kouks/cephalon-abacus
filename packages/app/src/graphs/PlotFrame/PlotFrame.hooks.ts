import { leftOf, widthOf } from '../time';
import type { PlotFrameProps } from './PlotFrame';

/** Each mark's place: a line at a moment, a band over a stretch. */
export const usePlotFrame = ({ marks = [], end }: PlotFrameProps) => ({
  marks: marks.map(({ id, t, until }) => ({
    id,
    isBand: until !== undefined,
    style: {
      left: leftOf(t, end),
      ...(until !== undefined && { width: widthOf(t, until, end) }),
    },
  })),
});
