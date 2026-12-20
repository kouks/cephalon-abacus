import type { Ref } from 'react';
import { Button, Link } from 'react-aria-components';

import { defined } from '@/ui/props';

import * as styles from './Footer.css';

export type FooterProps = {
  /** Starts the tutorial, or picks it up. Absent: there is none here, as on the landing page. */
  readonly onTutorial?: () => void;
  /** Its button, for focus to go back to as the tutorial closes. */
  readonly tutorialRef?: Ref<HTMLButtonElement>;
};

/**
 * The credits on every screen, as `NOTICE.md` words them: the wiki's data and its licence, and DE's
 * polarity marks. After them, the build screen's tutorial and where the source is.
 */
export const Footer = ({ onTutorial, tutorialRef }: FooterProps) => (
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
    <p className={styles.links}>
      {onTutorial !== undefined && (
        <Button {...defined({ ref: tutorialRef })} className={styles.button} onPress={onTutorial}>
          Tutorial
        </Button>
      )}
      <Link className={styles.link} href="https://github.com/kouks/cephalon-abacus">
        Source on GitHub
      </Link>
    </p>
  </footer>
);
