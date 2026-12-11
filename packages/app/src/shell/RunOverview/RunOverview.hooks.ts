import { barsOf } from '@/sample/bars';

import type { RunOverviewProps } from './RunOverview';

/** The whole run's bars, and the window as a band over them. */
export const useRunOverview = ({ fight, library, window, onWindow, marks }: RunOverviewProps) => {
  const end = fight.lasted;
  return {
    end,
    marks: [
      ...marks,
      ...(window ? [{ id: 'window', t: window.from, until: window.until, isRange: true }] : []),
    ],
    range: { label: 'Window', end, onChange: onWindow, ...(window && { range: window }) },
    bars: {
      label: 'The whole run',
      bars: barsOf(fight, { series: ['crits', 'dot'], library }),
      end,
    },
    reset: window && { onPress: () => onWindow(undefined) },
  };
};
