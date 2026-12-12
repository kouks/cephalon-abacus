import type { ReactNode } from 'react';
import { Link } from 'react-aria-components';

import { Button } from '@/ui/Button/Button';

import * as styles from './TopBar.css';
import { useTopBar } from './TopBar.hooks';

export type TopBarProps = {
  /** The game version the library targets: "44.1.4.1". */
  readonly gameVersion: string;
  /** The build tabs. */
  readonly children: ReactNode;
  readonly onShare: () => void;
};

/** The app's name, a link home, its builds, the game version it is for, and Share. */
export const TopBar = (props: TopBarProps) => {
  const { version } = useTopBar(props);
  return (
    <header className={styles.bar}>
      <h1 className={styles.name}>
        <Link href="/" className={styles.home}>
          Cephalon Abacus
        </Link>
      </h1>
      <div className={styles.tabs}>{props.children}</div>
      <div className={styles.end}>
        <span className={styles.version}>{version}</span>
        <Button variant="secondary" onPress={props.onShare}>
          Share
        </Button>
      </div>
    </header>
  );
};
