import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { NumberField } from '@/ui/NumberField/NumberField';
import { Panel } from '@/ui/Panel/Panel';
import { Select } from '@/ui/Select/Select';
import { SwitchField } from '@/ui/SwitchField/SwitchField';

import * as styles from './CombatPanel.css';
import { useCombatPanel } from './CombatPanel.hooks';

export type CombatPanelProps = {
  readonly scenario: Scenario;
  /** The build's weapon, whose kind says which rows show. */
  readonly weapon: Weapon;
  readonly onChange: (scenario: Scenario) => void;
};

/**
 * A gun's fight settings, each in the scenario's units: aiming, the form for an Incarnon weapon, and
 * the shot combo for a sniper rifle. A melee weapon has none: the Melee dialog sets it up (ABA-383).
 */
export const CombatPanel = (props: CombatPanelProps) => {
  const { aiming, incarnon, sniper } = useCombatPanel(props);
  return (
    <Panel variant="part" title="Combat">
      <div className={styles.fields}>
        {aiming !== undefined && <SwitchField {...aiming.aiming} />}
        {aiming?.zoom !== undefined && <Select {...aiming.zoom} />}
        {incarnon !== undefined && <SwitchField {...incarnon} />}
        {sniper !== undefined && <NumberField {...sniper} />}
      </div>
    </Panel>
  );
};
