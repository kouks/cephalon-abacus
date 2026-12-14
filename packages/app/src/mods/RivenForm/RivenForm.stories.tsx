import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library, weaponOf } from '@/testing/library';

import { EMPTY_DRAFT, type RivenDraft } from '../rivenDraft';
import { RivenForm, type RivenFormProps } from './RivenForm';

/** The form with its draft kept, as its dialog keeps it. */
const Kept = (props: RivenFormProps) => {
  const [draft, setDraft] = useState<RivenDraft>(props.value);
  return (
    <RivenForm
      {...props}
      value={draft}
      onChange={(next) => {
        setDraft(next);
        props.onChange(next);
      }}
    />
  );
};

const meta = {
  title: 'Mods/RivenForm',
  component: RivenForm,
  render: (args) => <Kept {...args} />,
  args: {
    weapon: weaponOf('soma-prime'),
    traits: library.rivens,
    value: EMPTY_DRAFT,
    onChange: fn(),
  },
} satisfies Meta<typeof RivenForm>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Nothing typed yet: a bare card, two stats to pick, and the buttons that add more. */
export const Empty: Story = {};

/** T-90's Felarx riven, as its card showed it, named by its rolls. */
export const Felarx: Story = {
  args: {
    weapon: weaponOf('felarx'),
    value: {
      positives: [
        { stat: 'multishot', value: 1.367 },
        { stat: 'toxin', value: 1.101 },
        { stat: 'weakPointDamage', value: 2.76 },
      ],
      negative: { stat: 'critChance', value: -0.887 },
      polarity: 'madurai',
    },
  },
};

/** Stats picked with no values yet: what each rolls, with no mark, and a negative added empty. */
export const Incomplete: Story = {
  args: { value: { positives: [{ stat: 'multishot' }, { stat: 'toxin' }], negative: {} } },
};

/** Critical Chance below what a rifle rolls with two positives: its field says so. */
export const OutOfRange: Story = {
  args: {
    value: {
      positives: [
        { stat: 'critChance', value: 1.5 },
        { stat: 'multishot', value: 1.1 },
      ],
    },
  },
};
