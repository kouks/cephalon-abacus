import type { ReactNode } from 'react';

import { Button } from '@/ui/Button/Button';

import * as styles from './TopBar.css';
import { useTopBar } from './TopBar.hooks';

export type TopBarProps = {
  /** The game version the library targets: "44.1.4.1". */
  readonly gameVersion: string;
  /** The build tabs. */
  readonly children: ReactNode;
  readonly onShare: () => void;
  readonly onSave: () => void;
};

/** The app's name, its builds, the game version it is for, and Share and Save. */
export const TopBar = (props: TopBarProps) => {
  const { version } = useTopBar(props);
  return (
    <header className={styles.bar}>
      <span className={styles.name}>Cephalon Abacus</span>
      <div className={styles.tabs}>{props.children}</div>
      <div className={styles.end}>
        <span className={styles.version}>{version}</span>
        <Button variant="secondary" onPress={props.onShare}>
          Share
        </Button>
        <Button onPress={props.onSave}>Save build</Button>
      </div>
    </header>
  );
};
