import type { Library } from '@abacus/data/load/library';

import { ComparePage } from '@/compare/ComparePage/ComparePage';
import type { Engine } from '@/engine/connectEngine';
import { RivenManager } from '@/mods/RivenManager/RivenManager';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Loading } from '@/ui/Loading/Loading';
import { Notices } from '@/ui/Notices/Notices';
import { defined } from '@/ui/props';
import { Toasts } from '@/ui/Toasts/Toasts';
import { Assumptions } from '@/results/Assumptions/Assumptions';

import { Analysis } from '../Analysis/Analysis';
import { pageTitleOf } from '../buildTabs';
import { BuildTabs } from '../BuildTabs/BuildTabs';
import { ConditionsSection } from '../ConditionsSection/ConditionsSection';
import { rivenManagerOf } from '../rivenManager';
import { RunSection } from '../RunSection/RunSection';
import type { Started } from '../savedBuilds';
import { ScreenFoot } from '../ScreenFoot/ScreenFoot';
import { TopBar } from '../TopBar/TopBar';
import { WeaponSection } from '../WeaponSection/WeaponSection';
import * as styles from './BuildScreen.css';
import { useBuildScreen } from './BuildScreen.hooks';

export type BuildScreenProps = {
  readonly engine: Engine;
  /** How long a change waits, in ms, before its fight runs: 2 s. Tests pass less. */
  readonly fightWait?: number;
  /** The weapon the first build is of, picked on the landing page: a bare Felarx without one. */
  readonly weapon?: Started;
};

type Screen = ReturnType<typeof useBuildScreen>;

type Of = { readonly screen: Screen; readonly library: Library; readonly engine: Engine };

/** The fight's runs all told, and the run picked in full, under the conditions. */
const Runs = ({ screen, library, engine }: Of) => (
  <Analysis
    engine={engine}
    library={library}
    scenario={screen.scenario}
    tab={screen.shown.id}
    isStale={screen.run.isStale}
    isOutOfDate={screen.run.isFightOutOfDate}
    {...defined({ fight: screen.run.fight, fightScenario: screen.run.fightScenario })}
  />
);

/** What is true in the fight, for the build on screen, under its tab's name. */
const Conditions = ({ screen, library }: Omit<Of, 'engine'>) => (
  <ConditionsSection
    library={library}
    build={screen.shown}
    buildName={screen.buildName}
    scenario={screen.scenario}
    onChange={screen.handleBuild}
    onScenarioChange={screen.handleCombat}
    onTargetChange={screen.handleTarget}
    gains={screen.run.gains}
    {...defined({ attacks: screen.attacks })}
  />
);

/**
 * The target and run, the results, the weapon and its mods, the fight's conditions,
 * and its runs all told, once the library is in.
 */
const Sections = ({ screen, library, engine }: Of) => (
  <>
    <RunSection
      library={library}
      scenario={screen.scenario}
      onChange={screen.handleChange}
      onRerun={screen.run.handleRerun}
      isStale={screen.run.isStale}
      isFightStale={screen.run.isFightStale}
      isFightOutOfDate={screen.run.isFightOutOfDate}
      onTargetChange={screen.handleTarget}
      onShowWarnings={screen.notices.handleShowWarnings}
      onShowLeftOut={screen.notices.handleShowLeftOut}
      progress={screen.run.progress}
      {...defined({ reply: screen.run.reply, fight: screen.run.fight })}
    />
    <WeaponSection
      library={library}
      engine={engine}
      build={screen.shown}
      buildName={screen.buildName}
      gains={screen.run.gains}
      isStale={screen.run.isStale}
      onChange={screen.handleBuild}
      rivens={screen.rivens}
      {...defined({ attacks: screen.attacks })}
    />
    <Conditions screen={screen} library={library} />
    <Runs screen={screen} library={library} engine={engine} />
  </>
);

type MainProps = { readonly screen: Screen; readonly engine: Engine; readonly fightWait?: number };

/** Compare's builds or the build shown, and the riven manager, once the library is in. */
const Main = ({ screen, engine, fightWait }: MainProps) => {
  const { library } = screen;
  if (library === undefined) return <Loading label="Loading the library" />;
  return (
    <>
      <RivenManager {...rivenManagerOf(library, engine, screen)} {...screen.rivens} />
      {screen.isComparing ? (
        <ComparePage
          engine={engine}
          library={library}
          state={screen.state}
          onChange={screen.setState}
          {...defined({ fightWait })}
        />
      ) : (
        <Sections screen={screen} library={library} engine={engine} />
      )}
    </>
  );
};

/** The app's home: the builds, the target and how the fight runs, and the build's results. */
export const BuildScreen = (props: BuildScreenProps) => {
  const screen = useBuildScreen(props);
  const { notices } = screen;
  return (
    <div className={styles.screen}>
      {/* React puts it in the head, before index.html's, and takes it out as the screen goes. */}
      {!screen.isComparing && <title>{pageTitleOf(screen.shown)}</title>}
      <TopBar gameVersion={screen.gameVersion} onShare={screen.handleShare} rivens={screen.rivens}>
        <BuildTabs {...screen.tabs} />
      </TopBar>
      <main className={styles.main}>
        <Main screen={screen} engine={props.engine} {...defined({ fightWait: props.fightWait })} />
      </main>
      <ScreenFoot screen={screen} engine={props.engine} />
      <Dialog {...notices.dialog}>
        {notices.hasWarnings && (
          <Notices warnings={notices.warnings} {...defined({ nameOf: notices.nameOf })} />
        )}
        {notices.isLeftOut && <Assumptions assumed={notices.assumed} />}
      </Dialog>
      <Toasts />
    </div>
  );
};
