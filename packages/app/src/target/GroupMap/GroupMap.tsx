import type { GroupLayout } from '@abacus/engine';

import { RoleMark } from '../RoleMark/RoleMark';
import { ROLE_PATHS } from '../roles';
import * as styles from './GroupMap.css';
import { useGroupMap } from './GroupMap.hooks';

export type GroupMapProps = {
  readonly layout: GroupLayout;
  /** Density targeting's radius in metres, drawn around the first target. */
  readonly radius?: number;
  /** A run that was fought there, on a larger map: how each enemy ended, and the one picked (ABA-601). */
  readonly run?: {
    /** Each enemy's place in the order they died, absent where it lived, and whether it was never the target. */
    readonly enemies: readonly { readonly order?: number; readonly isHollow: boolean }[];
    readonly picked?: number;
    readonly onPick: (index: number) => void;
  };
};

const PLAYER = 'M-6 -6L5 0L-6 6Z';

type Map = ReturnType<typeof useGroupMap>;

/** What each mark is, and how many enemies have it. */
const Legend = ({ hasYou, makeUp, ring, hasHollow, notes }: Map['legend']) => (
  <ul aria-label="On the map" className={styles.legend}>
    {hasYou && (
      <li className={styles.entry}>
        <svg className={styles.key} viewBox="-7 -7 14 14" aria-hidden="true">
          <path className={styles.player} d={PLAYER} />
        </svg>
        You
      </li>
    )}
    {makeUp.map(({ role, words: entry }) => (
      <li key={role} className={styles.entry}>
        <RoleMark role={role} />
        {entry}
      </li>
    ))}
    {hasHollow && (
      <li className={styles.entry}>
        <RoleMark role="fodder" isHollow />
        Never the target
      </li>
    )}
    {ring !== undefined && (
      <li className={styles.entry}>
        <svg className={styles.key} viewBox="-7 -7 14 14" aria-hidden="true">
          <circle className={styles.ring} r="5.5" />
        </svg>
        {ring}
      </li>
    )}
    {notes.map((note) => (
      <li key={note} className={styles.note}>
        {note}
      </li>
    ))}
  </ul>
);

/** An enemy's mark, with its number where it has one; a press picks it, as its row does by keyboard. */
const Mark = ({
  place,
  size,
  role,
  isHollow,
  order,
  onPress,
}: Omit<Map['marks'][number], 'id'>) => (
  <g transform={place} {...(onPress && { className: styles.pickable, onClick: onPress })}>
    {onPress !== undefined && <circle className={styles.reach} r="12" />}
    <path
      className={`${styles.roles[role]} ${isHollow ? styles.hollow : ''}`}
      d={ROLE_PATHS[role]}
      transform={size}
    />
    {order !== undefined && (
      <text className={styles.tick} x="9" y="-5">
        {order}
      </text>
    )}
  </g>
);

/**
 * A battle group from above as its fight starts: the player on the left, how far off to the right
 * over a scale in metres, or no player where they move to each target (a melee weapon, ABA-620), each enemy its role's mark, and a ring on the first target. Of a run, each
 * is numbered in the order they died, hollow where it was never the target, the ring on the one picked.
 */
export const GroupMap = (props: GroupMapProps) => {
  const { words, box, axis, marks, ring, radius, legend } = useGroupMap(props);
  return (
    <figure className={styles.map}>
      <svg role="img" aria-label={words} className={styles.picture} viewBox={box.viewBox}>
        <path className={styles.axis} d={axis.line} />
        {axis.ticks.map(({ x, label }) => (
          <text key={label} className={styles.tick} x={x} y={axis.labelsAt} textAnchor="middle">
            {label}
          </text>
        ))}
        {box.player !== undefined && (
          <path className={styles.player} d={PLAYER} transform={box.player} />
        )}
        {marks.map(({ id, ...mark }) => (
          <Mark key={id} {...mark} />
        ))}
        {radius !== undefined && <circle className={styles.radius} {...ring} r={radius} />}
        {ring !== undefined && <circle className={styles.ring} {...ring} r="9.5" />}
      </svg>
      <Legend {...legend} />
    </figure>
  );
};
