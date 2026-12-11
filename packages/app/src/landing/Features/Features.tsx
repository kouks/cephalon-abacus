import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { Feature } from '../Feature/Feature';
import { GroupTable } from '../GroupTable/GroupTable';
import { ModRow } from '../ModRow/ModRow';
import { RunsShowcase } from '../RunsShowcase/RunsShowcase';
import * as styles from './Features.css';
import { useFeatures } from './Features.hooks';

export type FeaturesProps = {
  readonly library: Library;
  /** The showcase's runs, once the engine has fought them. */
  readonly runs: SimulationResult | undefined;
};

/** What the app does: builds, enemies and fights, each beside the app's own panel of it. */
export const Features = (props: FeaturesProps) => {
  const { counts, mods, group } = useFeatures(props);
  return (
    <div className={styles.features}>
      <Feature title="Weapon builds" picture={<ModRow mods={mods} />}>
        {counts.weapons} weapons and {counts.mods} mods from the wiki, with arcanes, rivens,
        Incarnon forms, ability buffs and enemy debuffs. Capacity, polarities and Forma follow the
        game’s rules.
      </Feature>
      <Feature
        title="Enemies and battle groups"
        picture={<GroupTable name="Large room · Grineer · level 150" rows={group} />}
      >
        {counts.enemies} enemies at any level, on the Steel Path or off it. Health, shields and
        armor scale as they do in game, and battle groups of several enemies at once come next.
      </Feature>
      <Feature title="Simulated fights" picture={<RunsShowcase runs={props.runs} />}>
        A fight empties the magazine, reloads, stacks statuses and ticks their damage, second by
        second. It runs 200 times, and the results give the median, the best tenth and the worst.
      </Feature>
    </div>
  );
};
