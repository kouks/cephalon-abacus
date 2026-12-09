import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { WeaponPicker } from '@/weapons/WeaponPicker/WeaponPicker';
import { Button } from '@/ui/Button/Button';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';
import { Stepper } from '@/ui/Stepper/Stepper';
import { TextField } from '@/ui/TextField/TextField';

import { ModCard } from '../ModCard/ModCard';
import type { RivenDraft } from '../rivenDraft';
import * as styles from './RivenForm.css';
import { type StatField, useRivenForm } from './RivenForm.hooks';

export type RivenFormProps = {
  readonly weapons: readonly Weapon[];
  /** What it starts with: a riven to change. */
  readonly defaultValue?: { readonly weaponId: string; readonly draft: RivenDraft };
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
 * A riven from what the game shows: its weapon, name, rank, drain and polarity, and up to four
 * stats and a spliced trait, each in the unit its card shows. Its card shows beside it as it is.
 */
export const RivenForm = (props: RivenFormProps) => {
  const form = useRivenForm(props);
  return (
    <div className={styles.form}>
      <div className={styles.fields}>
        <WeaponPicker {...form.weapon} />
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
      <div className={styles.preview}>
        {form.card !== undefined && <ModCard {...form.card} />}
        <List title="Can't make it yet" items={form.problems} />
        <List title="Left out" items={form.leftOut} />
        <Button variant="primary" onPress={form.handleSave} {...form.save}>
          Save riven
        </Button>
      </div>
    </div>
  );
};
