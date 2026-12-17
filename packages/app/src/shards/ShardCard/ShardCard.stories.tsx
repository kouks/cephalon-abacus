import type { Meta, StoryObj } from '@storybook/react-vite';

import { moduleOf } from '@/testing/library';

import { ShardCard } from './ShardCard';

const meta = {
  title: 'Shards/ShardCard',
  component: ShardCard,
  args: {
    mod: moduleOf('tauforged-crimson-shard-secondary-critical-chance'),
    emptyLabel: 'No shard',
  },
} satisfies Meta<typeof ShardCard>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One slot of the shelf, 136px wide as in the design. */
const slot: Story['decorators'] = [
  (Story) => (
    <div style={{ width: 136 }}>
      <Story />
    </div>
  ),
];

export const Tauforged: Story = { decorators: slot };

export const Plain: Story = {
  args: { mod: moduleOf('emerald-shard-toxin-status-damage') },
  decorators: slot,
};

/** A bonus that reaches no weapon. */
export const NoWeaponBonus: Story = {
  args: { mod: moduleOf('azure-shard-other') },
  decorators: slot,
};

export const Empty: Story = { args: { mod: undefined }, decorators: slot };

const RACK = [
  'tauforged-crimson-shard-secondary-critical-chance',
  'crimson-shard-secondary-critical-chance',
  'tauforged-topaz-shard-heat-kill-critical-chance',
  'emerald-shard-toxin-status-damage',
  'amber-shard-other',
  'tauforged-violet-shard-primary-electricity',
  'azure-shard-other',
];

/** Every colour on one shelf, plain and Tauforged, then an empty slot. */
export const Rack: Story = {
  render: () => (
    <div style={{ display: 'flex' }}>
      {[...RACK, undefined].map((id) => (
        <div key={id ?? 'empty'} style={{ width: 136 }}>
          <ShardCard mod={id === undefined ? undefined : moduleOf(id)} emptyLabel="No shard" />
        </div>
      ))}
    </div>
  ),
};
