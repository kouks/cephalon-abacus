import type { Library } from '@abacus/data/load/library';
import type { Spread } from '@abacus/engine';

import { Feature } from '../Feature/Feature';
import { GroupTable } from '../GroupTable/GroupTable';
import { ModRow } from '../ModRow/ModRow';
import { RunsShowcase } from '../RunsShowcase/RunsShowcase';
import * as styles from './Features.css';
import { useFeatures } from './Features.hooks';

export type FeaturesProps = {
  readonly library: Library;
  /** How the showcase's runs came out. */
  readonly spread: Spread;
};

/** What the app does: builds, enemies and fights, each beside the app's own panel of it. */
export const Features = (props: FeaturesProps) => {
  const { counts, mods, group } = useFeatures(props);
  return (
    <div className={styles.features}>
      <Feature title="Weapon builds, rivens and Incarnon" picture={<ModRow mods={mods} />}>
        {counts.weapons} weapons and {counts.mods} mods from the wiki, with arcanes, ability buffs
        and enemy debuffs. Capacity, polarities and Forma follow the game’s rules.
      </Feature>
      <Feature
        title="Steel Path enemies and battle groups"
        picture={<GroupTable name="Large room · Grineer · level 150" rows={group} />}
      >
        {counts.enemies} enemies at any level, on the Steel Path or off it. Health, shields and
        armor scale as they do in game. A battle group puts up to 40 of them in one fight.
      </Feature>
      <Feature
        title="DPS and time to kill, simulated"
        picture={<RunsShowcase spread={props.spread} />}
      >
        A fight empties the magazine, reloads, stacks statuses and ticks their damage, second by
        second. It runs 200 times, and the results give the median, the best tenth and the worst.
      </Feature>
    </div>
  );
};
