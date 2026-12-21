import type { DamageType } from '@abacus/data/schema/damageType';
import type { Module } from '@abacus/data/schema/module';

import { Button } from '@/ui/Button/Button';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';
import { Stepper, type StepperProps } from '@/ui/Stepper/Stepper';
import { Switch, type SwitchProps } from '@/ui/Switch/Switch';
import { DamageText } from '@/damage/DamageText/DamageText';

import * as styles from './BuffChip.css';
import { useBuffChip } from './BuffChip.hooks';

export type BuffChipProps = {
  readonly module: Module;
  /** The weapon's tags (`weaponTagsOf`): what it gives is what reaches the weapon. */
  readonly tags?: ReadonlySet<string>;
  /** Its caster's ability strength, where not the player's: a squadmate's buff (BIBLE §13). */
  readonly abilityStrength?: number;
  /** The player's, which it takes without one of its own. */
  readonly playerStrength: number;
  /** The player's ability duration, which Redline's bonuses scale with (T-121). Absent: 100%. */
  readonly playerDuration?: number;
  /** A strength typed in or Override switched on, or none where it was cleared or switched off. */
  readonly onStrengthChange: (strength: number | undefined) => void;
  readonly onRemove: () => void;
  /** The element its extra hit is of, where its caster picks one: Resupply's (ABA-366). */
  readonly element?: DamageType;
  readonly onElementChange: (element: DamageType) => void;
  /** The stacks it starts the fight with, where it has them: Vicious Bond's companion hits. */
  readonly stacks?: StepperProps;
  /** Reloading by casting it, where a reload clears its extra hit: Resupply's (ABA-389). */
  readonly reload?: SwitchProps;
};

type StrengthProps = NonNullable<ReturnType<typeof useBuffChip>['strength']>;

/** The caster's strength, and Override level with its box. */
const Strength = ({ field, override }: StrengthProps) => (
  <>
    <div className={styles.field}>
      <NumberField {...field} />
    </div>
    <div className={styles.override}>
      <Switch {...override} />
    </div>
  </>
);

/**
 * A buff or debuff in the fight: its name and remove on one row, what it gives under them, then its
 * caster's strength where it scales, locked at the player's but where overridden (ABA-558), the element where its caster picks one, the stacks it starts with where it has them (ABA-368), and reloading by its cast where a reload clears it (ABA-389).
 */
export const BuffChip = (props: BuffChipProps) => {
  const chip = useBuffChip(props);
  return (
    <div role="group" aria-label={props.module.name} className={styles.chip}>
      <strong className={styles.name}>
        <DamageText>{props.module.name}</DamageText>
      </strong>
      <Button
        variant="ghost"
        size="xs"
        icon="close"
        label={chip.removeLabel}
        onPress={props.onRemove}
      />
      <p className={styles.gives}>
        <DamageText>{chip.gives}</DamageText>
      </p>
      {chip.hasControls && (
        <div className={styles.controls}>
          {chip.strength !== undefined && <Strength {...chip.strength} />}
          {chip.element !== undefined && (
            <div className={styles.field}>
              <Select {...chip.element} />
            </div>
          )}
          {props.stacks !== undefined && <Stepper {...props.stacks} />}
          {props.reload !== undefined && <Switch {...props.reload} />}
        </div>
      )}
    </div>
  );
};
