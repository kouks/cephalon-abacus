import { Link } from 'react-aria-components';

import { Logo } from '@/ui/Logo/Logo';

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
      <Logo size={28} />
      <span className={styles.name}>
        <span className={styles.first}>Cephalon</span> Abacus
      </span>
    </Link>
    <span className={styles.version}>{version}</span>
  </header>
);
