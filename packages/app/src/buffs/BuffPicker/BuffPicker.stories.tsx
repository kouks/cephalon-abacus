import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library, weaponOf } from '@/testing/library';

import { BuffPicker } from './BuffPicker';

const modules = [...library.modules.values()];

const meta = {
  title: 'Buffs/BuffPicker',
  component: BuffPicker,
  args: { modules, weapon: weaponOf('braton'), added: [], onChange: fn() },
  render: (args) => {
    const Stateful = () => {
      const [added, setAdded] = useState(args.added);
      return (
        <BuffPicker
          {...args}
          added={added}
          onChange={(id, isAdded) => {
            setAdded(isAdded ? [...added, id] : added.filter((each) => each !== id));
            args.onChange(id, isAdded);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof BuffPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Nothing in the fight yet. Ticking one adds it; unticking takes it out. */
export const Nothing: Story = {};

/** Roar, Death's Harvest, Hakchum and Vicious Bond in the fight, as the design's example has them. */
export const SomeAdded: Story = {
  args: { added: ['roar', 'deaths-harvest', 'hakchum', 'vicious-bond'] },
};
