import { Link } from 'react-aria-components';

import { ModTile } from '@/mods/ModTile/ModTile';
import { Icon } from '@/ui/Icon/Icon';

import type { FeaturedBuild } from '../featuredBuilds';
import * as styles from './FeaturedBuilds.css';

export type FeaturedBuildsProps = {
  /** What each card shows, worked out ahead of time (`featured.json`). */
  readonly builds: readonly FeaturedBuild[];
};

const Metric = ({ label, value }: { readonly label: string; readonly value: string }) => (
  <div className={styles.metric}>
    <dt className={styles.label}>{label}</dt>
    <dd className={styles.value}>{value}</dd>
  </div>
);

/**
 * One build: its name a link to it, stretched over the card, so the whole card opens it and a
 * screen reader hears the build's name alone. Its target, numbers and mods are what it shows.
 */
const Card = ({ build }: { readonly build: FeaturedBuild }) => (
  <li className={styles.card}>
    <div>
      <h3 className={styles.name}>
        <Link href={`/share${build.hash}`} className={styles.link}>
          {build.name}
          {build.label !== undefined && <span className={styles.secondary}> · {build.label}</span>}
        </Link>
      </h3>
      <p className={styles.target}>{build.target}</p>
    </div>
    <dl className={styles.metrics}>
      <Metric label="DPS" value={build.dps} />
      <Metric label="Time to kill" value={build.timeToKill} />
    </dl>
    <ul aria-label="Mods" className={styles.mods}>
      {build.mods.map((mod, slot) => (
        <li key={String(slot)}>
          <ModTile mod={mod} />
        </li>
      ))}
    </ul>
    <span className={styles.call}>
      Open build
      <Icon name="arrowRight" />
    </span>
  </li>
);

/**
 * Builds picked by hand, each with its numbers worked out ahead of time, so the page fights
 * nothing, and each opening the build screen on its build (ABA-497). With none, no strip.
 */
export const FeaturedBuilds = ({ builds }: FeaturedBuildsProps) =>
  builds.length === 0 ? null : (
    <section aria-labelledby="featured" className={styles.strip}>
      <div className={styles.head}>
        <h2 id="featured" className={styles.heading}>
          Featured builds
        </h2>
        <p className={styles.note}>Each number is the median of its simulated fights</p>
      </div>
      <ul className={styles.cards}>
        {builds.map((build) => (
          <Card key={build.hash} build={build} />
        ))}
      </ul>
    </section>
  );
