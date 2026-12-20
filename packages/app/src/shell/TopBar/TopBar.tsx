import type { ReactNode } from 'react';
import { Link } from 'react-aria-components';

import { Button } from '@/ui/Button/Button';
import { LinkButton } from '@/ui/LinkButton/LinkButton';
import { Logo } from '@/ui/Logo/Logo';

import * as styles from './TopBar.css';
import { useTopBar } from './TopBar.hooks';

export type TopBarProps = {
  /** The game version the library targets: "44.1.4.1". */
  readonly gameVersion: string;
  /** The build tabs. */
  readonly children: ReactNode;
  readonly onShare: () => void;
  /** The riven manager, which Rivens opens (ABA-493). */
  readonly rivens: { readonly onOpenChange: (isOpen: boolean) => void };
  /** The name is the page's heading, as on the build screen; the landing page has its own. */
  readonly isTitle?: boolean;
};

const BUG_REPORT = 'https://github.com/kouks/cephalon-abacus/issues/new?template=bug-report.yml';

/**
 * The app's name, a link home, its builds, the game version it is for, Report a bug, Rivens and
 * Share.
 */
export const TopBar = (props: TopBarProps) => {
  const { version, Name, handleRivens } = useTopBar(props);
  return (
    <header className={styles.bar}>
      <Name className={styles.name}>
        <Link href="/" className={styles.home}>
          <Logo size={20} />
          Cephalon Abacus
        </Link>
      </Name>
      <div className={styles.tabs}>{props.children}</div>
      <div className={styles.end}>
        <span className={styles.version}>{version}</span>
        <LinkButton variant="ghost" href={BUG_REPORT} target="_blank">
          Report a bug
        </LinkButton>
        <Button variant="ghost" onPress={handleRivens}>
          Rivens
        </Button>
        <Button variant="secondary" onPress={props.onShare} data-tutorial="share">
          Share
        </Button>
      </div>
    </header>
  );
};
