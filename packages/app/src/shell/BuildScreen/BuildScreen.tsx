import type { Engine } from '@/engine/connectEngine';
import { Dialog } from '@/ui/Dialog/Dialog';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { Loading } from '@/ui/Loading/Loading';
import { Notices } from '@/ui/Notices/Notices';
import { defined } from '@/ui/props';
import { Toasts } from '@/ui/Toasts/Toasts';

import { BuildTabs } from '../BuildTabs/BuildTabs';
import { Footer } from '../Footer/Footer';
import { RunSection } from '../RunSection/RunSection';
import { TopBar } from '../TopBar/TopBar';
import * as styles from './BuildScreen.css';
import { useBuildScreen } from './BuildScreen.hooks';

export type BuildScreenProps = { readonly engine: Engine };

/** The app's home: the builds, the target and how the fight runs, and the build's results. */
export const BuildScreen = (props: BuildScreenProps) => {
  const screen = useBuildScreen(props);
  const { library, run, notices } = screen;
  return (
    <div className={styles.screen}>
      <TopBar
        gameVersion={screen.gameVersion}
        onShare={screen.handleShare}
        onSave={screen.handleSave}
      >
        <BuildTabs {...screen.tabs} />
      </TopBar>
      <main className={styles.main}>
        {screen.isComparing && (
          <EmptyState title="Compare">Builds side by side come with the comparison.</EmptyState>
        )}
        {!screen.isComparing && library === undefined && <Loading label="Loading the library" />}
        {!screen.isComparing && library !== undefined && (
          <RunSection
            library={library}
            scenario={screen.scenario}
            onChange={screen.handleChange}
            onRerun={run.handleRerun}
            onChangeTarget={screen.handleChangeTarget}
            onShowWarnings={notices.handleShowWarnings}
            onShowLeftOut={notices.handleShowLeftOut}
            {...defined({ reply: run.reply, fight: run.fight, done: run.done })}
          />
        )}
      </main>
      <Footer />
      <Dialog {...notices.dialog}>
        <Notices warnings={notices.warnings} {...defined({ nameOf: notices.nameOf })} />
      </Dialog>
      <Toasts />
    </div>
  );
};
