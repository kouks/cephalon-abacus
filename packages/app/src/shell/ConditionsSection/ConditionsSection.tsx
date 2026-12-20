import { Button } from 'react-aria-components';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { AttackMetrics } from '@abacus/engine';

import { band, ruled, subhead } from '@/ui/Band.css';
import { heading } from '@/ui/Fold.css';
import { Icon } from '@/ui/Icon/Icon';
import { Tooltip } from '@/ui/Tooltip/Tooltip';

import type { Build } from '../builds';
import type { Gains } from '../modSlots';
import { ConditionsDialog } from '../ConditionsDialog/ConditionsDialog';
import { ConditionsTip } from '../ConditionsTip/ConditionsTip';
import { TargetDialog } from '../TargetDialog/TargetDialog';
import * as styles from './ConditionsSection.css';
import { useConditionsSection } from './ConditionsSection.hooks';

export type ConditionsSectionProps = {
  readonly library: Library;
  readonly build: Build;
  /** What the build's tab says: "A · Felarx". */
  readonly buildName: string;
  /** The scenario on screen: the build's, with the target and run settings the builds share. */
  readonly scenario: Scenario;
  /** What each module adds to burst DPS, by its id: the Warframe's cards show theirs. */
  readonly gains: Gains;
  /** The engine's numbers for each firing mode, whose first hit lists the conditionals. */
  readonly attacks?: readonly AttackMetrics[];
  readonly onChange: (build: Build) => void;
  /** A combat setting's change, which can be the build's or the fight's. */
  readonly onScenarioChange: (scenario: Scenario) => void;
  /** A target set up in the target dialog, opened where a module counts a status on it. */
  readonly onTargetChange: (scenario: Scenario) => void;
};

/**
 * What is true in the fight, in a line: a button for each of its dialog's tabs, saying what that
 * tab is set to, which opens the dialog at it; its tooltip lists the tab's items in full.
 */
export const ConditionsSection = (props: ConditionsSectionProps) => {
  const section = useConditionsSection(props);
  return (
    <section
      aria-labelledby={section.headingId}
      className={`${band} ${ruled} ${section.isMelee ? styles.meleeBand : styles.band}`}
    >
      <div className={styles.title}>
        <h2 id={section.headingId} className={heading}>
          Fight conditions
        </h2>
      </div>
      {section.tabs.map((tab) => (
        <Tooltip key={tab.id} isWide content={<ConditionsTip label={tab.label} rows={tab.rows} />}>
          <Button className={styles.open} data-tutorial={tab.id} onPress={tab.onOpen}>
            <span className={styles.text}>
              <span className={subhead}>{tab.label}</span>
              <span className={styles.summary}>{tab.summary}</span>
            </span>
            <span className={styles.chevron}>
              <Icon name="chevronRight" />
            </span>
          </Button>
        </Tooltip>
      ))}
      <ConditionsDialog {...section.dialog}>
        {section.target !== undefined && <TargetDialog isOpen {...section.target} />}
      </ConditionsDialog>
    </section>
  );
};
