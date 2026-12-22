import type { Weapon } from '@abacus/data/schema/weapon';

import type { Engine } from '@/engine/connectEngine';
import { GuideList } from '@/guides/GuideList/GuideList';
import { RivenManager } from '@/mods/RivenManager/RivenManager';
import { BuildTabs } from '@/shell/BuildTabs/BuildTabs';
import { Footer } from '@/shell/Footer/Footer';
import { TopBar } from '@/shell/TopBar/TopBar';
import { Button } from '@/ui/Button/Button';
import { Loading } from '@/ui/Loading/Loading';
import { WeaponDialog } from '@/weapons/WeaponDialog/WeaponDialog';

import { FEATURED_BUILDS } from '../featuredBuilds';
import { FeaturedBuilds } from '../FeaturedBuilds/FeaturedBuilds';
import { Features } from '../Features/Features';
import { LandingHeader } from '../LandingHeader/LandingHeader';
import { frame, heading, lead, picture, text } from '../Page.css';
import { ShotShowcase } from '../ShotShowcase/ShotShowcase';
import { TestsTable } from '../TestsTable/TestsTable';
import * as styles from './LandingPage.css';
import { useLandingPage } from './LandingPage.hooks';

export type LandingPageProps = {
  readonly engine: Engine;
  /** The weapon picked for a new build, and the name typed for it. */
  readonly onStart: (weapon: Weapon, label: string) => void;
  /** The build screen, on the builds kept, the one picked on screen. */
  readonly onOpen: () => void;
};

type Of = { readonly page: ReturnType<typeof useLandingPage> };

const Hero = ({ page }: Of) => (
  <section aria-labelledby="top" className={styles.hero}>
    <div className={styles.intro}>
      <h1 id="top" className={styles.title}>
        A Warframe DPS calculator and damage simulator that shows every factor
      </h1>
      <p className={lead}>
        It works out a weapon build’s DPS and time to kill against an enemy at its level, shot by
        shot, and its numbers are checked against in-game tests.
      </p>
      <div className={styles.call}>
        <Button variant="primary" size="lg" onPress={page.handleStart}>
          {page.call}
        </Button>
        <span className={styles.note}>Free and open source. No account.</span>
      </div>
    </div>
    <div className={styles.shot}>
      <ShotShowcase shot={page.shot} />
    </div>
  </section>
);

const Checked = ({ page }: Of) => (
  <section aria-labelledby="checked" className={styles.checked}>
    <div className={styles.band}>
      <div className={text}>
        <h2 id="checked" className={heading}>
          Checked against the game
        </h2>
        <p className={lead}>
          Readings taken in the Simulacrum are tests. All {page.tests.count} run on every change,
          and when the engine and the game disagree, the change doesn’t ship.
        </p>
        <dl className={styles.points}>
          {page.points.map(({ title, words }) => (
            <div key={title}>
              <dt className={styles.point}>{title}</dt>
              <dd className={styles.pointWords}>{words}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={picture}>
        <div className={frame}>
          <TestsTable {...page.tests} />
        </div>
      </div>
    </div>
  </section>
);

const Start = ({ page }: Of) => (
  <section aria-labelledby="start" className={styles.start}>
    <h2 id="start" className={heading}>
      Start with a weapon
    </h2>
    <p className={styles.startWords}>
      Pick a weapon, then add mods, choose the enemy and run the fight.
    </p>
    <Button variant="primary" size="lg" onPress={page.handleStart}>
      {page.call}
    </Button>
  </section>
);

/** The page's own header, or the build screen's on the builds kept, with their riven manager. */
const Header = ({ page: { kept, version } }: Of) =>
  kept === undefined ? (
    <LandingHeader version={version} />
  ) : (
    <>
      <TopBar
        gameVersion={kept.gameVersion}
        isTitle={false}
        onShare={kept.handleShare}
        rivens={kept.rivens}
      >
        <BuildTabs {...kept.tabs} />
      </TopBar>
      {kept.manager !== undefined && <RivenManager {...kept.manager} {...kept.rivens} />}
    </>
  );

/**
 * What the app is, shown with its own panels on a real fight, builds featured (ABA-497), the
 * in-game tests it is checked against, a button that picks a new build's weapon, and the guides
 * (ABA-651). The header is the build screen's, with their tabs, once the browser keeps builds.
 */
export const LandingPage = (props: LandingPageProps) => {
  const page = useLandingPage(props);
  return (
    <div className={styles.page}>
      <Header page={page} />
      {page.library === undefined ? (
        <main className={styles.loading}>
          <Loading label="Loading the library" />
        </main>
      ) : (
        <main>
          <Hero page={page} />
          <FeaturedBuilds builds={FEATURED_BUILDS} library={page.library} />
          <section aria-labelledby="does" className={styles.does}>
            <h2 id="does" className={styles.doesHeading}>
              What it does
            </h2>
            <Features library={page.library} spread={page.spread} />
          </section>
          <Checked page={page} />
          <Start page={page} />
          <GuideList id="guides" title="How Warframe damage works" />
        </main>
      )}
      <Footer />
      <WeaponDialog title="Add build" weapons={page.weapons} {...page.dialog} />
    </div>
  );
};
