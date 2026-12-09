import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';

import { buffOptions } from '../buffs';
import { BuffPicker } from './BuffPicker';

const modules = [...library.modules.values()];

const meta = {
  title: 'Buffs/BuffPicker',
  component: BuffPicker,
  args: { modules, added: [], onPick: fn() },
  render: (args) => {
    const Stateful = () => {
      const [added, setAdded] = useState(args.added);
      return (
        <BuffPicker
          {...args}
          added={added}
          onPick={(id) => {
            setAdded([...added, id]);
            args.onPick(id);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof BuffPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Everything there is to add. Picking one takes it off the list. */
export const Everything: Story = {};

/** Roar, Damage Blessing and Sonar are in the fight already. */
export const SomeAdded: Story = { args: { added: ['roar', 'damage-blessing', 'sonar'] } };

export const AllAdded: Story = { args: { added: buffOptions(modules, []).map(({ id }) => id) } };
