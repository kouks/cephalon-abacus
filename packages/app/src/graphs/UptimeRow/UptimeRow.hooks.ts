import { formatShare } from '@/format/numbers';

import { placeIn, widthIn } from '../time';
import type { UptimeRowProps } from './UptimeRow';

/** A band this much of the plot wide or more says its stacks. */
const WIDE = 3;

/** Each stretch it was up with its stacks, each refresh, and the share of what the plot shows it was up. */
export const useUptimeRow = (props: UptimeRowProps) => {
  const { label, spans, notches = [], start = 0, end } = props;
  const on = spans.filter(({ share, t, until }) => share > 0 && until > start && t < end);
  const time = on.reduce(
    (sum, { t, until }) => sum + Math.max(Math.min(until, end) - Math.max(t, start), 0),
    0,
  );
  const uptime = formatShare(end > start ? time / (end - start) : 0);
  const scale = { start, end };
  return {
    cells: on.map(({ t, until, text }) => {
      const from = Math.max(t, start);
      const width = widthIn(from, Math.min(until, end), scale);
      return {
        key: `${String(t)}-${String(until)}`,
        text: text !== undefined && Number.parseFloat(width) >= WIDE ? text : undefined,
        style: { left: placeIn(from, scale), width },
      };
    }),
    notches: notches
      .filter((t) => t > start && t < end)
      .map((t) => ({ key: String(t), style: { left: placeIn(t, scale) } })),
    uptime,
    summary: `${label}: up ${uptime} of the window`,
  };
};
