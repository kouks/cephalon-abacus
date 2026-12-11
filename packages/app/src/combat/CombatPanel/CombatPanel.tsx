import type { Scenario } from '@abacus/data/schema/scenario';
import type { Stance } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

import { NumberField } from '@/ui/NumberField/NumberField';
import { Panel } from '@/ui/Panel/Panel';
import { Select } from '@/ui/Select/Select';
import * as control from '@/ui/Control.css';
import { Switch, type SwitchProps } from '@/ui/Switch/Switch';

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

/** A switch laid out as a field: its label above, and On or Off beside it in the box row. */
const SwitchField = (props: SwitchProps) => (
  <div className={control.field}>
    <span className={control.label} aria-hidden="true">
      {props.label}
    </span>
    <div className={styles.switchBox}>
      <Switch {...props} isLabelHidden states={{ on: 'On', off: 'Off' }} />
    </div>
  </div>
);

/**
 * The fight's settings, each in the scenario's units: those of every weapon, then aiming for a gun,
 * the form for an Incarnon weapon, the combo, heavy attack and stance for a melee weapon, and the
 * shot combo for a sniper rifle.
 */
export const CombatPanel = (props: CombatPanelProps) => {
  const { every, aiming, incarnon, melee, sniper } = useCombatPanel(props);
  return (
    <Panel variant="part" title="Combat">
      <div className={styles.fields}>
        <NumberField {...every.strength} />
        <NumberField {...every.killRate} />
        <NumberField {...every.duration} />
        {aiming !== undefined && <SwitchField {...aiming.aiming} />}
        {aiming?.zoom !== undefined && <Select {...aiming.zoom} />}
        {incarnon !== undefined && <SwitchField {...incarnon} />}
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
