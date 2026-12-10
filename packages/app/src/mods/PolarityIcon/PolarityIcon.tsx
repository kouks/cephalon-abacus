import type { Polarity } from '@abacus/data/schema/module';

import { GLYPHS, type GlyphPath } from '../polarityGlyphs';
import { POLARITY_NAMES } from '../polarities';
import * as styles from './PolarityIcon.css';

export type PolarityIconProps = { readonly polarity: Polarity };

/** A universal slot takes any mod: an empty ring, dashed, as no mark of DE's stands for it. */
const UNIVERSAL = 'M19.5 12 A7.5 7.5 0 1 1 4.5 12 A7.5 7.5 0 1 1 19.5 12 Z';

const Path = ({ d, fill, stroke, evenOdd, translate }: GlyphPath) => (
  <path
    d={d}
    fill={fill ? 'currentColor' : 'none'}
    stroke={stroke ? 'currentColor' : 'none'}
    fillRule={evenOdd ? 'evenodd' : 'nonzero'}
    {...(translate !== undefined && { transform: `translate(${translate.join(',')})` })}
  />
);

/** A polarity's mark as the game draws it, named for screen readers. */
export const PolarityIcon = ({ polarity }: PolarityIconProps) => {
  const label = `${POLARITY_NAMES[polarity]} polarity`;
  if (polarity === 'universal') {
    return (
      <svg className={styles.icon} viewBox="0 0 24 24" role="img" aria-label={label}>
        <path d={UNIVERSAL} className={styles.dashed} />
      </svg>
    );
  }
  const { viewBox, paths } = GLYPHS[polarity];
  return (
    <svg className={styles.icon} viewBox={viewBox} role="img" aria-label={label}>
      {paths.map((path) => (
        <Path key={path.d} {...path} />
      ))}
    </svg>
  );
};
