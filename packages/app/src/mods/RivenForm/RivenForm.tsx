import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { Button } from '@/ui/Button/Button';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';
import { Stepper } from '@/ui/Stepper/Stepper';
import { TextField } from '@/ui/TextField/TextField';

import { ModCard } from '../ModCard/ModCard';
import type { RivenDraft, Traits } from '../rivenDraft';
import * as styles from './RivenForm.css';
import { type StatField, useRivenForm } from './RivenForm.hooks';

export type RivenFormProps = {
  /** The build's: the riven is for its slot and class, and rolls as its kind does. */
  readonly weapon: Weapon;
  /** The library's riven stats, for what each rolls and the name the rolls give. */
  readonly traits: Traits;
  /** What it starts with: a riven to change. */
  readonly defaultValue?: RivenDraft;
  /** The riven made, and the rank it is at. */
  readonly onSave: (riven: Module, rank: number) => void;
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
 * A riven from what the game shows: its name, rank, drain and polarity, and up to four stats, a
 * spliced trait among them, each in the unit its card shows and under it what it rolls. Its card,
 * named by its rolls, builds on the left as it is typed (ABA-352).
 */
export const RivenForm = (props: RivenFormProps) => {
  const form = useRivenForm(props);
  return (
    <div className={styles.form}>
      <div className={styles.preview}>
        {form.card !== undefined && <ModCard {...form.card} />}
        <List title="Can't make it yet" items={form.problems} />
        <List title="Left out" items={form.leftOut} />
        <Button variant="primary" onPress={form.handleSave} {...form.save}>
          Save and equip
        </Button>
      </div>
      <div className={styles.fields}>
        <TextField {...form.name} />
        <div className={styles.row}>
          <Stepper {...form.rank} />
          <NumberField {...form.drain} />
          <Select {...form.polarity} />
        </div>
        <fieldset className={styles.stats}>
          <legend className={styles.legend}>Stats</legend>
          {form.stats.map((stat) => (
            <Stat key={stat.select.label} {...stat} />
          ))}
        </fieldset>
      </div>
    </div>
  );
};
