import { GUN_WORDS } from '@/format/attackWords';
import { barsOf, plainBarsOf } from '@/sample/bars';

import type { RunOverviewProps } from './RunOverview';

/** The whole run's bars, and the window as a band over them. */
export const useRunOverview = ({ fight, library, window, onWindow, marks }: RunOverviewProps) => {
  const end = fight.lasted;
  return {
    end,
    marks,
    range: { label: 'Window', end, onChange: onWindow, ...(window && { range: window }) },
    bars: {
      label: 'The whole run',
      // Plain bars have no tooltip, so no word of a shot's.
      bars: plainBarsOf(barsOf(fight, { series: ['crits', 'dot'], library, words: GUN_WORDS })),
      end,
    },
    reset: window && { onPress: () => onWindow(undefined) },
  };
};
