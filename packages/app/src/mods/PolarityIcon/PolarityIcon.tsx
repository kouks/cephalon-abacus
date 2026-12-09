import type { Polarity } from '@abacus/data/schema/module';

import * as styles from './PolarityIcon.css';

export type PolarityIconProps = { readonly polarity: Polarity };

/** Simple shapes of our own for each polarity, on a 24-unit grid. */
const PATHS: Readonly<Record<Polarity, string>> = {
  madurai: 'M12 4.5 L20 18.5 H4 Z',
  vazarin: 'M19.5 12 A7.5 7.5 0 1 1 4.5 12 A7.5 7.5 0 1 1 19.5 12 Z',
  naramon: 'M6 6 H18 V18 H6 Z',
  zenurik: 'M12 3.5 L20.5 12 L12 20.5 L3.5 12 Z',
  unairu: 'M4.5 6 L19.5 18 V6 L4.5 18 Z',
  penjaga: 'M4 16 A8 8 0 0 1 20 16 Z',
  umbra: 'M15.5 5.37 A7.5 7.5 0 1 0 15.5 18.63 A7 7 0 0 1 15.5 5.37 Z',
  universal: 'M19.5 12 A7.5 7.5 0 1 1 4.5 12 A7.5 7.5 0 1 1 19.5 12 Z',
};

const NAMES: Readonly<Record<Polarity, string>> = {
  madurai: 'Madurai',
  vazarin: 'Vazarin',
  naramon: 'Naramon',
  zenurik: 'Zenurik',
  unairu: 'Unairu',
  penjaga: 'Penjaga',
  umbra: 'Umbra',
  universal: 'Universal',
};

/** A polarity's mark, named for screen readers; a universal one is drawn dashed. */
export const PolarityIcon = ({ polarity }: PolarityIconProps) => (
  <svg
    className={styles.icon}
    viewBox="0 0 24 24"
    role="img"
    aria-label={`${NAMES[polarity]} polarity`}
  >
    <path d={PATHS[polarity]} className={polarity === 'universal' ? styles.dashed : styles.solid} />
  </svg>
);
