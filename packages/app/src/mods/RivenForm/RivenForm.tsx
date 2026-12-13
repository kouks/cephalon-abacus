import type { ReactNode } from 'react';

import { MAX_RANK } from '@abacus/data/riven/rivenOf';
import type { Weapon } from '@abacus/data/schema/weapon';

import { Button } from '@/ui/Button/Button';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';

import { ModCard } from '../ModCard/ModCard';
import type { RivenDraft, Traits } from '../rivenDraft';
import * as styles from './RivenForm.css';
import { type StatField, useRivenForm } from './RivenForm.hooks';

export type RivenFormProps = {
  /** The build's: the riven is for its slot and class, and rolls as its kind does. */
  readonly weapon: Weapon;
  /** The library's riven stats, for what each rolls and the name the rolls give. */
  readonly traits: Traits;
  readonly value: RivenDraft;
  readonly onChange: (draft: RivenDraft) => void;
  /** Above the stats: the drop target for a screenshot of the riven. */
  readonly children?: ReactNode;
};

const Stat = ({ select, value }: StatField) => (
  <div className={styles.stat}>
    <Select {...select} />
    <NumberField {...value} />
  </div>
);

const List = ({ title, items }: { readonly title: string; readonly items: readonly string[] }) =>
  items.length > 0 && (
    <div className={styles.notes}>
      <h3 className={styles.notesTitle}>{title}</h3>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );

/**
 * A riven at max rank from what its card shows: two or three positives and a negative or none,
 * each with what it rolls under it, and its polarity. Its card, named by its rolls, builds on the
 * left as it is typed (ABA-352).
 */
export const RivenForm = (props: RivenFormProps) => {
  const form = useRivenForm(props);
  return (
    <div className={styles.form}>
      <div className={styles.preview}>
        {form.card !== undefined && <ModCard mod={form.card} rank={MAX_RANK} />}
        <List title="Can't make it yet" items={form.problems} />
        <List title="Left out" items={form.leftOut} />
      </div>
      <div className={styles.fields}>
        {props.children}
        <fieldset className={styles.stats}>
          <legend className={styles.legend}>Positives</legend>
          {form.positives.map((stat) => (
            <Stat key={stat.select.label} {...stat} />
          ))}
          <div>
            <Button size="sm" variant="ghost" icon={form.third.icon} onPress={form.third.onPress}>
              {form.third.label}
            </Button>
          </div>
        </fieldset>
        <fieldset className={styles.stats}>
          <legend className={styles.legend}>Negative</legend>
          <Stat {...form.negative} />
        </fieldset>
        <div className={styles.stat}>
          <Select {...form.polarity} />
        </div>
      </div>
    </div>
  );
};
