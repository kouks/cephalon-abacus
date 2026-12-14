import type { Progenitor } from '@abacus/data/schema/progenitor';

import * as control from '@/ui/Control.css';
import { NumberField } from '@/ui/NumberField/NumberField';
import type { Option } from '@/ui/options';
import { Select } from '@/ui/Select/Select';

import * as styles from './ValenceBonus.css';
import { useValenceBonus } from './ValenceBonus.hooks';

export type ValenceBonusProps = {
  /** None first where the weapon has no bonus of its own, then each element with its mark. */
  readonly options: readonly Option[];
  /** The build's bonus, or else the weapon's own; none where neither has one. */
  readonly value?: Progenitor;
  /** A new bonus, or none. */
  readonly onChange: (progenitor: Progenitor | undefined) => void;
};

/**
 * A Kuva, Tenet or Coda weapon's bonus element: its element, and its share of base damage, 25% to
 * 60%, once it has one.
 */
export const ValenceBonus = (props: ValenceBonusProps) => {
  const bonus = useValenceBonus(props);
  return (
    <div role="group" aria-labelledby={bonus.labelId} className={styles.group}>
      <span id={bonus.labelId} className={control.label}>
        Valence bonus
      </span>
      <div className={styles.fields}>
        <Select
          label="Valence bonus, element"
          isLabelHidden
          options={props.options}
          {...bonus.element}
        />
        {bonus.share !== undefined && (
          <NumberField label="Valence bonus, share of base damage" isLabelHidden {...bonus.share} />
        )}
      </div>
    </div>
  );
};
