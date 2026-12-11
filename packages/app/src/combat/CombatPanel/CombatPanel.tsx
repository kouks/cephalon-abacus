import type { Scenario } from '@abacus/data/schema/scenario';
import type { Stance } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

import { NumberField } from '@/ui/NumberField/NumberField';
import { Panel } from '@/ui/Panel/Panel';
import { Select } from '@/ui/Select/Select';
import * as control from '@/ui/Control.css';
import { Switch } from '@/ui/Switch/Switch';

import * as styles from './CombatPanel.css';
import { useCombatPanel } from './CombatPanel.hooks';

export type CombatPanelProps = {
  readonly scenario: Scenario;
  /** The build's weapon, whose kind says which rows show. */
  readonly weapon: Weapon;
  /** Every stance there is: a melee weapon lists those of its class. */
  readonly stances: readonly Stance[];
  readonly onChange: (scenario: Scenario) => void;
};

/**
 * The fight's settings, each in the scenario's units: those of every weapon, then aiming for a gun,
 * the combo, heavy attack and stance for a melee weapon, and the shot combo for a sniper rifle.
 */
export const CombatPanel = (props: CombatPanelProps) => {
  const { every, aiming, melee, sniper } = useCombatPanel(props);
  return (
    <Panel variant="part" title="Combat">
      <div className={styles.fields}>
        <NumberField {...every.strength} />
        <NumberField {...every.killRate} />
        <NumberField {...every.duration} />
        {aiming !== undefined && (
          <div className={control.field}>
            <span className={control.label} aria-hidden="true">
              {aiming.aiming.label}
            </span>
            <div className={styles.switchBox}>
              <Switch {...aiming.aiming} isLabelHidden states={{ on: 'On', off: 'Off' }} />
            </div>
          </div>
        )}
        {aiming?.zoom !== undefined && <Select {...aiming.zoom} />}
        {sniper !== undefined && <NumberField {...sniper} />}
        {melee !== undefined && (
          <>
            <NumberField {...melee.combo} />
            <Select {...melee.heavy} />
            <Select {...melee.stance} />
            <Select {...melee.input} />
          </>
        )}
      </div>
    </Panel>
  );
};
