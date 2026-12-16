import { Meter } from 'react-aria-components';

import { MAX_RANK } from '@abacus/data/riven/rivenOf';
import type { Weapon } from '@abacus/data/schema/weapon';

import { Button } from '@/ui/Button/Button';
import { ComboBox } from '@/ui/ComboBox/ComboBox';
import { Icon } from '@/ui/Icon/Icon';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';

import { ModCard } from '../ModCard/ModCard';
import type { RivenDraft, Traits } from '../rivenDraft';
import * as styles from './RivenForm.css';
import { type StatField, type StatRolls, useRivenForm } from './RivenForm.hooks';

export type RivenFormProps = {
  /** The build's: the riven is for its slot and class, and rolls as its kind does. */
  readonly weapon: Weapon;
  /** The library's riven stats, for what each rolls and the name the rolls give. */
  readonly traits: Traits;
  readonly value: RivenDraft;
  readonly onChange: (draft: RivenDraft) => void;
};

/** Out of what it rolls: said beside it, as the field says to a screen reader. */
const OutOfRange = ({ range }: StatRolls) => (
  <span className={styles.out} aria-hidden="true">
    <span className={styles.outTitle}>
      <Icon name="warning" />
      Out of range
    </span>
    <span>{range}</span>
  </span>
);

/** The least it rolls, a track with a mark where the value sits, and the most. */
const Rolls = (rolls: StatRolls) => {
  if (rolls.isOut) return <OutOfRange {...rolls} />;
  const ends = (mark: number | undefined) => (
    <>
      <span>{rolls.leastText}</span>
      <span className={styles.track}>
        {mark !== undefined && (
          <span className={styles.mark} style={{ left: `${String(mark)}%` }} />
        )}
      </span>
      <span>{rolls.mostText}</span>
    </>
  );
  if (rolls.value === undefined) {
    return (
      <span className={styles.rolls} aria-hidden="true">
        {ends(undefined)}
      </span>
    );
  }
  return (
    <Meter
      className={styles.rolls}
      aria-label={rolls.name}
      minValue={rolls.least}
      maxValue={rolls.most}
      value={rolls.value}
      {...(rolls.valueText === undefined ? {} : { valueLabel: rolls.valueText })}
    >
      {({ percentage }) => ends(percentage)}
    </Meter>
  );
};

const Stat = ({ select, value, rolls }: StatField) => (
  <div className={styles.stat}>
    <ComboBox {...select} />
    {value !== undefined && <NumberField {...value} />}
    {rolls !== undefined && <Rolls {...rolls} />}
  </div>
);

type Form = ReturnType<typeof useRivenForm>;

const Toggle = ({ label, icon, onPress }: Form['third']) => (
  <Button size="sm" variant="ghost" icon={icon} onPress={onPress}>
    {label}
  </Button>
);

/** Its group once added, "Remove the negative" under its row; till then "Add a negative". */
const Negative = ({ negative, negativeButton }: Form) =>
  negative === undefined ? (
    <Toggle {...negativeButton} />
  ) : (
    <fieldset className={styles.negative}>
      <legend className={styles.legend}>Negative</legend>
      <Stat {...negative} />
      <Toggle {...negativeButton} />
    </fieldset>
  );

/**
 * A riven at max rank from what its card shows: two or three positives and a negative or none,
 * each with what it rolls beside it (ABA-370). Its card, named by its rolls, builds as it is typed
 * (ABA-352), its polarity under it.
 */
export const RivenForm = (props: RivenFormProps) => {
  const form = useRivenForm(props);
  return (
    <div className={styles.form}>
      <div className={styles.preview}>
        {form.card !== undefined && <ModCard mod={form.card} rank={MAX_RANK} />}
        <Select {...form.polarity} />
      </div>
      <div className={styles.fields}>
        <fieldset className={styles.stats}>
          <legend className={styles.legend}>Positives</legend>
          {form.positives.map((stat) => (
            <Stat key={stat.select.label} {...stat} />
          ))}
          <Toggle {...form.third} />
        </fieldset>
        <Negative {...form} />
      </div>
    </div>
  );
};
