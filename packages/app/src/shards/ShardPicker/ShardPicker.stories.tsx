import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, screen, userEvent } from 'storybook/test';

import { library } from '@/testing/library';

import { shardsOf } from '../shardOptions';
import { ShardPicker } from './ShardPicker';

const SHARDS = shardsOf(library);

const meta = {
  title: 'Shards/ShardPicker',
  component: ShardPicker,
  args: {
    label: 'Shard 1',
    shards: SHARDS,
    value: SHARDS.find(({ id }) => id === 'tauforged-topaz-shard-heat-kill-critical-chance'),
    strength: 'tauforged',
    onChange: fn(),
  },
  // A slot's width, as on the Warframe tab, with room under it for the list.
  decorators: [
    (Story) => (
      <div style={{ width: 136, height: 520 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ShardPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

const open = async () => {
  await userEvent.click(await screen.findByRole('button', { name: /Shard 1/ }));
};

/** Closed: the slot's shard by its gem and colour. */
export const Closed: Story = {};

export const Empty: Story = { args: { value: undefined } };

/** Open on the slot's strength, Tauforged, its shard ticked; colours with a weapon bonus first. */
export const Tauforged: Story = { play: open };

/** Switched to normal shards: the slot keeps its Tauforged one. */
export const Normal: Story = {
  play: async () => {
    await open();
    await userEvent.click(await screen.findByRole('radio', { name: 'Normal' }));
  },
};

/** A colour searched: its shards alone, without None. */
export const Search: Story = {
  args: { value: undefined, strength: 'normal' },
  play: async () => {
    await open();
    await userEvent.keyboard('violet');
  },
};

export const NothingFound: Story = {
  args: { value: undefined },
  play: async () => {
    await open();
    await userEvent.keyboard('lightning');
  },
};
