import { Link } from 'react-aria-components';

import type { Library } from '@abacus/data/load/library';

import { ModTile } from '@/mods/ModTile/ModTile';
import { killLabel } from '@/results/killTime';
import { FormationPicture } from '@/target/FormationPicture/FormationPicture';
import { Icon } from '@/ui/Icon/Icon';

import type { FeaturedBuild } from '../featuredBuilds';
import { GroupMakeUp } from '../GroupMakeUp/GroupMakeUp';
import * as styles from './FeaturedBuilds.css';

export type FeaturedBuildsProps = {
  /** What each card shows, worked out ahead of time (`featured.json`). */
  readonly builds: readonly FeaturedBuild[];
  /** Where a formation's picture stands its enemies from. */
  readonly library: Library;
};

type CardProps = { readonly build: FeaturedBuild; readonly library: Library };

const Metric = ({ label, value }: { readonly label: string; readonly value: string }) => (
  <div className={styles.metric}>
    <dt className={styles.label}>{label}</dt>
    <dd className={styles.value}>{value}</dd>
  </div>
);

/** The build's name, a link to it, and what it is fought against: a group with its formation's picture. */
const Heading = ({ build, library }: CardProps) => (
  <div className={styles.top}>
    <div>
      <h3 className={styles.name}>
        <Link href={`/share${build.hash}`} className={styles.link}>
          {build.name}
          {build.label !== undefined && <span className={styles.secondary}> · {build.label}</span>}
        </Link>
      </h3>
      <p className={styles.target}>{build.target}</p>
      {build.group !== undefined && <GroupMakeUp makeUp={build.group.makeUp} />}
    </div>
    {build.group !== undefined && (
      <FormationPicture formation={build.group.formation} library={library} />
    )}
  </div>
);

/**
 * One build: its name a link to it, stretched over the card, so the whole card opens it and a
 * screen reader hears the build's name alone. Its target, numbers and mods are what it shows.
 */
const Card = ({ build, library }: CardProps) => (
  <li className={styles.card}>
    <Heading build={build} library={library} />
    <dl className={styles.metrics}>
      <Metric label="DPS" value={build.dps} />
      <Metric label={killLabel(build.group !== undefined)} value={build.timeToKill} />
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
export const FeaturedBuilds = ({ builds, library }: FeaturedBuildsProps) =>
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
          <Card key={build.hash} build={build} library={library} />
        ))}
      </ul>
    </section>
  );
