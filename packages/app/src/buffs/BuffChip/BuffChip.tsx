import type { Module } from '@abacus/data/schema/module';

import { Button } from '@/ui/Button/Button';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Stepper, type StepperProps } from '@/ui/Stepper/Stepper';
import { DamageText } from '@/damage/DamageText/DamageText';

import * as styles from './BuffChip.css';
import { useBuffChip } from './BuffChip.hooks';

export type BuffChipProps = {
  readonly module: Module;
  /** Its caster's ability strength, where not the player's: a squadmate's buff (BIBLE §13). */
  readonly abilityStrength?: number;
  /** The player's, which it takes without one of its own. */
  readonly playerStrength: number;
  /** A strength typed in, or none where the field was cleared: the player's again. */
  readonly onStrengthChange: (strength: number | undefined) => void;
  readonly onRemove: () => void;
  /** The stacks it starts the fight with, where it has them: Vicious Bond's companion hits. */
  readonly stacks?: StepperProps;
};

/**
 * A buff or debuff in the fight: its name and remove on one row, what it gives under them, then its
 * caster's strength where it scales and the stacks it starts with where it has them (ABA-368).
 */
export const BuffChip = (props: BuffChipProps) => {
  const chip = useBuffChip(props);
  return (
    <div role="group" aria-label={props.module.name} className={styles.chip}>
      <strong className={styles.name}>{props.module.name}</strong>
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
      {(chip.strength !== undefined || props.stacks !== undefined) && (
        <div className={styles.controls}>
          {chip.strength !== undefined && (
            <div className={styles.strength}>
              <NumberField {...chip.strength} />
            </div>
          )}
          {props.stacks !== undefined && <Stepper {...props.stacks} />}
        </div>
      )}
    </div>
  );
};
