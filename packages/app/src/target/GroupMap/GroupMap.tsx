import type { GroupLayout } from '@abacus/engine';

import { RoleMark } from '../RoleMark/RoleMark';
import { ROLE_PATHS } from '../roles';
import * as styles from './GroupMap.css';
import { useGroupMap } from './GroupMap.hooks';

export type GroupMapProps = {
  readonly layout: GroupLayout;
  /** Density targeting's radius in metres, drawn around the first target. */
  readonly radius?: number;
};

const PLAYER = 'M-6 -6L5 0L-6 6Z';

/** What each mark is, and how many enemies have it. */
const Legend = ({ makeUp }: Pick<ReturnType<typeof useGroupMap>, 'makeUp'>) => (
  <ul aria-label="On the map" className={styles.legend}>
    <li className={styles.entry}>
      <svg className={styles.key} viewBox="-7 -7 14 14" aria-hidden="true">
        <path className={styles.player} d={PLAYER} />
      </svg>
      You
    </li>
    {makeUp.map(({ role, words: entry }) => (
      <li key={role} className={styles.entry}>
        <RoleMark role={role} />
        {entry}
      </li>
    ))}
    <li className={styles.entry}>
      <svg className={styles.key} viewBox="-7 -7 14 14" aria-hidden="true">
        <circle className={styles.ring} r="5.5" />
      </svg>
      First target
    </li>
  </ul>
);

/**
 * A battle group from above as its fight starts: the player on the left, how far off to the right
 * over a scale in metres, each enemy its role's mark, and a ring on the first target.
 */
export const GroupMap = (props: GroupMapProps) => {
  const { words, box, axis, marks, first, radius, makeUp } = useGroupMap(props);
  return (
    <figure className={styles.map}>
      <svg role="img" aria-label={words} className={styles.picture} viewBox={box.viewBox}>
        <path className={styles.axis} d={axis.line} />
        {axis.ticks.map(({ x, label }) => (
          <text key={label} className={styles.tick} x={x} y={axis.labelsAt} textAnchor="middle">
            {label}
          </text>
        ))}
        <path className={styles.player} d={PLAYER} transform={box.player} />
        {marks.map(({ id, role, transform }) => (
          <path
            key={id}
            className={styles.roles[role]}
            d={ROLE_PATHS[role]}
            transform={transform}
          />
        ))}
        {radius !== undefined && <circle className={styles.radius} {...first} r={radius} />}
        <circle className={styles.ring} {...first} r="9.5" />
      </svg>
      <Legend makeUp={makeUp} />
    </figure>
  );
};
