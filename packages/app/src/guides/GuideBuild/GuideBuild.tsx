import { Link } from 'react-aria-components';

import type { FeaturedBuild } from '@/landing/featuredBuilds';
import { killLabel } from '@/results/killTime';
import { Icon } from '@/ui/Icon/Icon';

import * as styles from './GuideBuild.css';

export type GuideBuildProps = {
  /** The featured build a guide points at, its numbers as the landing page's card shows them. */
  readonly build: FeaturedBuild;
};

const Metric = ({ label, value }: { readonly label: string; readonly value: string }) => (
  <span className={styles.metric}>
    <span className={styles.label}>{label}</span>
    <span className={styles.value}>{value}</span>
  </span>
);

/**
 * A guide's live example (ABA-651): the build its text names, what it is fought against, its DPS
 * and time to kill, the whole card a link that opens it on the build screen.
 */
export const GuideBuild = ({ build }: GuideBuildProps) => (
  <Link href={`/share${build.hash}`} className={styles.card}>
    <span className={styles.what}>
      <span className={styles.name}>{build.name}</span>
      <span className={styles.target}>{build.target}</span>
    </span>
    <span className={styles.metrics}>
      <Metric label="DPS" value={build.dps} />
      <Metric label={killLabel(build.group !== undefined)} value={build.timeToKill} />
    </span>
    <span className={styles.call}>
      Open build
      <Icon name="arrowRight" />
    </span>
  </Link>
);
