import { Link } from 'react-aria-components';

import { container } from '../Page.css';
import * as styles from './LandingHeader.css';

export type LandingHeaderProps = {
  /** The game version the library is on, "Update 44, Hotfix 44.1.4.1", once it is in. */
  readonly version: string | undefined;
};

/** The mark and name, a link to the top, and the game version the library is on. */
export const LandingHeader = ({ version }: LandingHeaderProps) => (
  <header className={`${container} ${styles.header}`}>
    <Link href="/" className={styles.brand}>
      <svg viewBox="0 0 64 64" width="28" height="28" aria-hidden className={styles.mark}>
        <path d="M20 40H44" className={styles.rod} />
        <path d="M12 54L32 10L52 54" className={styles.frame} />
        <circle cx="32" cy="40" r="5.5" className={styles.bead} />
      </svg>
      <span className={styles.name}>
        <span className={styles.first}>Cephalon</span> Abacus
      </span>
    </Link>
    <span className={styles.version}>{version}</span>
  </header>
);
