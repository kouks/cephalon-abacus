import { formatShare } from '@/format/numbers';

import { heightOf, placeIn, widthIn } from '../time';
import type { UptimeRowProps } from './UptimeRow';

/** Each stretch it was on, and the share of what the plot shows it was on. */
export const useUptimeRow = (props: UptimeRowProps) => {
  const { spans, start = 0, end } = props;
  const on = spans.filter(({ share }) => share > 0);
  const time = on.reduce(
    (sum, { t, until }) => sum + Math.max(Math.min(until, end) - Math.max(t, start), 0),
    0,
  );
  return {
    cells: on.map(({ t, until, share }) => ({
      key: `${String(t)}-${String(until)}`,
      style: {
        left: placeIn(t, props),
        width: widthIn(t, until, props),
        height: heightOf(share, 1),
      },
    })),
    uptime: formatShare(end > start ? time / (end - start) : 0),
  };
};
