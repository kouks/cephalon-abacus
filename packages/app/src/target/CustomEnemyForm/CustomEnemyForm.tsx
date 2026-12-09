import type { Library } from '@abacus/data/load/library';
import type { Enemy } from '@abacus/data/schema/enemy';

import { Button } from '@/ui/Button/Button';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';
import { TextField } from '@/ui/TextField/TextField';

import * as styles from './CustomEnemyForm.css';
import { useCustomEnemyForm } from './CustomEnemyForm.hooks';

export type CustomEnemyFormProps = {
  /** Its factions, and the curves each one's enemies grow along. */
  readonly library: Library;
  /** The game version the library targets, which the enemy records. */
  readonly gameVersion: string;
  readonly onSave: (enemy: Enemy) => void;
};

/** An enemy of the player's own: its stats at its base level and its head, saved for reuse. */
export const CustomEnemyForm = (props: CustomEnemyFormProps) => {
  const { name, faction, numbers, save } = useCustomEnemyForm(props);
  return (
    <div className={styles.form}>
      <div className={styles.fields}>
        <TextField {...name} />
        <Select {...faction} />
        {numbers.map((field) => (
          <NumberField key={field.label} {...field} />
        ))}
      </div>
      <Button onPress={save.handleSave} {...save.button}>
        Save to my enemies
      </Button>
    </div>
  );
};
