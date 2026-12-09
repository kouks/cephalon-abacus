import { formatShare } from '@/format/numbers';

import { heightOf, leftOf, widthOf } from '../time';
import type { UptimeRowProps } from './UptimeRow';

/** Each stretch it was on, and the share of the fight it was. */
export const useUptimeRow = ({ spans, end }: UptimeRowProps) => {
  const on = spans.filter(({ share }) => share > 0);
  const time = on.reduce((sum, { t, until }) => sum + Math.min(until, end) - t, 0);
  return {
    cells: on.map(({ t, until, share }) => ({
      key: `${String(t)}-${String(until)}`,
      style: { left: leftOf(t, end), width: widthOf(t, until, end), height: heightOf(share, 1) },
    })),
    uptime: formatShare(end > 0 ? time / end : 0),
  };
};
