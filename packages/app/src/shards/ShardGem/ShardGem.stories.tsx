import type { Meta, StoryObj } from '@storybook/react-vite';

import { shardColourSchema } from '@abacus/data/schema/shard';

import { ShardGem } from './ShardGem';

const meta = {
  title: 'Shards/ShardGem',
  component: ShardGem,
  args: { colour: 'topaz', isTauforged: true },
} satisfies Meta<typeof ShardGem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Tauforged: Story = {};

export const Plain: Story = { args: { isTauforged: false } };

/** Every colour, plain over Tauforged. */
export const Colours: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 16px)', gap: 8 }}>
      {[false, true].flatMap((isTauforged) =>
        shardColourSchema.options.map((colour) => (
          <ShardGem
            key={`${colour}${String(isTauforged)}`}
            colour={colour}
            isTauforged={isTauforged}
          />
        )),
      )}
    </div>
  ),
};
