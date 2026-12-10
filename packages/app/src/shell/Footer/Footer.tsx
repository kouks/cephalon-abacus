import { Link } from 'react-aria-components';

import * as styles from './Footer.css';

/**
 * The credits on every screen, as `NOTICE.md` words them: the wiki's data and its licence, and DE's
 * polarity marks.
 */
export const Footer = () => (
  <footer className={styles.footer}>
    <p className={styles.credits}>
      Game data from the{' '}
      <Link className={styles.link} href="https://wiki.warframe.com">
        Warframe Wiki
      </Link>{' '}
      (
      <Link className={styles.link} href="https://creativecommons.org/licenses/by-nc-sa/3.0/">
        CC BY-NC-SA 3.0
      </Link>
      ). Polarity and damage type marks © Digital Extremes. A fan project, not affiliated with
      Digital Extremes.
    </p>
  </footer>
);
