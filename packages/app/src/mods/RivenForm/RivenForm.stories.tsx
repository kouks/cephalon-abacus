import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { library, weaponOf } from '@/testing/library';

import { RivenForm } from './RivenForm';

const meta = {
  title: 'Mods/RivenForm',
  component: RivenForm,
  args: { weapon: weaponOf('soma-prime'), traits: library.rivens, onSave: fn() },
} satisfies Meta<typeof RivenForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

/** T-90's Felarx riven, as its card showed it at rank 8, named by its rolls. */
export const Felarx: Story = {
  args: {
    weapon: weaponOf('felarx'),
    defaultValue: {
      name: '',
      rank: 8,
      drain: 18,
      polarity: 'madurai',
      stats: [
        { stat: 'multishot', value: 1.367 },
        { stat: 'weakPointDamage', value: 2.76 },
        { stat: 'toxin', value: 1.101 },
        { stat: 'critChance', value: -0.887 },
        {},
      ],
    },
  },
};

/** At rank 3, its stats are a third of what they will be: the card shows them at rank 8. */
export const BelowMaxRank: Story = {
  args: {
    defaultValue: {
      name: '',
      rank: 3,
      drain: 13,
      polarity: 'naramon',
      stats: [
        { stat: 'critDamage', value: 0.42 },
        { stat: 'grineer', value: 1.2 },
        { stat: 'zoom', value: -0.3 },
        {},
        { stat: 'viral', value: 0.5 },
      ],
    },
  },
};

/** A stat picked with no value yet: the form says so, and can't save. */
export const Incomplete: Story = {
  args: {
    defaultValue: { name: 'Soma', rank: 8, stats: [{ stat: 'multishot' }, {}, {}, {}, {}] },
  },
};

/** Critical Chance below what a rifle rolls with two positives: its field says so. */
export const OutOfRange: Story = {
  args: {
    defaultValue: {
      name: '',
      rank: 8,
      stats: [{ stat: 'critChance', value: 1.5 }, { stat: 'multishot', value: 1.1 }, {}, {}, {}],
    },
  },
};
