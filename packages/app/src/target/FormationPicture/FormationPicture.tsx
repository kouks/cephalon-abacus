import type { Library } from '@abacus/data/load/library';
import type { Formation } from '@abacus/data/schema/group';

import * as styles from './FormationPicture.css';
import { useFormationPicture } from './FormationPicture.hooks';

export type FormationPictureProps = {
  readonly formation: Formation;
  readonly library: Library;
};

/** A formation as a small picture: 12 enemies where the engine stands them, the player to the left. */
export const FormationPicture = (props: FormationPictureProps) => {
  const { viewBox, dots } = useFormationPicture(props);
  return (
    <svg className={styles.picture} viewBox={viewBox} aria-hidden="true">
      {dots.map((dot) => (
        <circle key={`${String(dot.cx)} ${String(dot.cy)}`} {...dot} r="0.55" />
      ))}
    </svg>
  );
};
