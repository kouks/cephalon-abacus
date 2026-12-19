import { capitalised } from '@/format/attackWords';
import { widthIn } from '@/graphs/time';

import { buildPaint } from '../buildColours';
import { killsOf, timeAt, timeTicksOf } from '../fightRows';
import { fightWordsOf } from '../fightWords';
import type { KillStripProps } from './KillStrip';

/** Each build's lane, in px. */
const LANE_PX = 28;

/** Each build's lane: its letter just before its rod or bead, the rod and the bead, or none. */
export const useKillStrip = ({ builds, end, isGroup }: KillStripProps) => {
  const words = fightWordsOf(isGroup);
  const kills = killsOf(builds, end, words);
  const x = timeAt(end);
  return {
    label: kills.label,
    none: capitalised(words.none),
    times: timeTicksOf(end),
    style: { height: `${String(LANE_PX * builds.length)}px` },
    marks: kills.marks.map(({ id, letter, colour, rod, bead }, index) => {
      const from = rod?.from ?? bead;
      return {
        id,
        letter,
        style: { ...buildPaint(colour), top: `${String(LANE_PX * index)}px` },
        place: { left: from === undefined ? '0%' : x(from) },
        ...(rod && { rod: { left: x(rod.from), width: widthIn(rod.from, rod.until, { end }) } }),
        ...(bead !== undefined && { bead: { left: x(bead) } }),
      };
    }),
  };
};
