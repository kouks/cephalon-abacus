import type { Weapon } from '@abacus/data/schema/weapon';

import type { Engine } from '@/engine/connectEngine';
import { Footer } from '@/shell/Footer/Footer';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Loading } from '@/ui/Loading/Loading';
import { WeaponPicker } from '@/weapons/WeaponPicker/WeaponPicker';

import { Features } from '../Features/Features';
import { LandingHeader } from '../LandingHeader/LandingHeader';
import { frame, heading, lead, picture, text } from '../Page.css';
import { ShotShowcase } from '../ShotShowcase/ShotShowcase';
import { TestsTable } from '../TestsTable/TestsTable';
import * as styles from './LandingPage.css';
import { useLandingPage } from './LandingPage.hooks';

export type LandingPageProps = {
  readonly engine: Engine;
  /** The weapon picked for the first build. */
  readonly onStart: (weapon: Weapon) => void;
};

type Of = { readonly page: ReturnType<typeof useLandingPage> };

const Hero = ({ page }: Of) => (
  <section aria-labelledby="top" className={styles.hero}>
    <div className={styles.intro}>
      <h1 id="top" className={styles.title}>
        A Warframe damage calculator that shows every factor
      </h1>
      <p className={lead}>
        It simulates a weapon build against an enemy at its level, shot by shot, and its numbers are
        checked against in-game tests.
      </p>
      <div className={styles.call}>
        <Button variant="primary" size="lg" onPress={page.handleStart}>
          Create your first build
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
      Create your first build
    </Button>
  </section>
);

/**
 * What the app is, shown with its own panels on a real fight, the in-game tests it is checked
 * against, and a button that picks the first build's weapon, once the library is in.
 */
export const LandingPage = (props: LandingPageProps) => {
  const page = useLandingPage(props);
  return (
    <div className={styles.page}>
      <LandingHeader version={page.version} />
      {page.library === undefined ? (
        <main className={styles.loading}>
          <Loading label="Loading the library" />
        </main>
      ) : (
        <main>
          <Hero page={page} />
          <section aria-labelledby="does" className={styles.does}>
            <h2 id="does" className={styles.doesHeading}>
              What it does
            </h2>
            <Features library={page.library} runs={page.runs} />
          </section>
          <Checked page={page} />
          <Start page={page} />
        </main>
      )}
      <Footer />
      <Dialog title="Pick a weapon" {...page.dialog}>
        <WeaponPicker weapons={page.weapons} onChange={page.handleWeapon} />
      </Dialog>
    </div>
  );
};
