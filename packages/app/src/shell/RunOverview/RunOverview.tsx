import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { BarSeries } from '@/graphs/BarSeries/BarSeries';
import type { Mark } from '@/graphs/events';
import { PlotFrame } from '@/graphs/PlotFrame/PlotFrame';
import { RangeSelection } from '@/graphs/RangeSelection/RangeSelection';
import type { Range } from '@/graphs/time';
import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';

import * as styles from './RunOverview.css';
import { useRunOverview } from './RunOverview.hooks';

export type RunOverviewProps = {
  readonly fight: SimulationResult;
  readonly library: Library;
  /** The stretch the views show: the whole run where absent. */
  readonly window?: Range;
  readonly onWindow: (window: Range | undefined) => void;
  /** The events shown through every row. */
  readonly marks: readonly Mark[];
};

/** The whole run in small, a drag across it picking the window, and the way back to the whole run. */
export const RunOverview = (props: RunOverviewProps) => {
  const { end, marks, range, bars, reset } = useRunOverview(props);
  return (
    <PlotFrame
      size="short"
      end={end}
      marks={marks}
      label={
        <span className={styles.title}>
          <span className={subhead}>Overview</span>
          Drag to pick a window
        </span>
      }
      side={reset && <Button icon="reset" label="Show the whole run" variant="ghost" {...reset} />}
    >
      <RangeSelection {...range}>
        <BarSeries {...bars} />
      </RangeSelection>
    </PlotFrame>
  );
};
