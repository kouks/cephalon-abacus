import { Slider, SliderThumb, SliderTrack } from 'react-aria-components';

import { RoleMark } from '@/target/RoleMark/RoleMark';

import type { Kill } from '../events';
import { PlotTip } from '../PlotTip/PlotTip';
import * as styles from './KillMarks.css';
import { useKillMarks } from './KillMarks.hooks';

export type KillMarksProps = {
  readonly kills: readonly Kill[];
  readonly start?: number;
  readonly end: number;
};

/**
 * A group's kills over time, each a mark of its enemy's role, with how many more died at once. The one
 * under the pointer shows its tooltip; by keyboard the lane is one slider, as marks side by side are
 * too close to be a target each.
 */
export const KillMarks = (props: KillMarksProps) => {
  const { lane, marks, slider, thumb, description, tooltip } = useKillMarks(props);
  return (
    <div className={styles.lane} {...lane}>
      {marks.map(({ id, style, more, ...mark }) => (
        <span key={id} className={styles.mark} style={style} aria-hidden>
          <RoleMark {...mark} />
          {more !== undefined && <span className={styles.more}>{more}</span>}
        </span>
      ))}
      {marks.length > 0 && (
        <Slider className={styles.lane} {...slider}>
          <SliderTrack className={styles.track}>
            <SliderThumb className={styles.thumb} {...thumb} />
          </SliderTrack>
        </Slider>
      )}
      <span id={description.id} hidden>
        {description.text}
      </span>
      {tooltip !== undefined && <PlotTip {...tooltip} />}
    </div>
  );
};
