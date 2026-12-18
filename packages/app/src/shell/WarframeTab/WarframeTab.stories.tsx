import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { library } from '@/testing/library';
import { band } from '@/ui/Band.css';

import { DEFAULT_BUILDS } from '../builds';
import { WarframeTab } from './WarframeTab';

const felarx = must(DEFAULT_BUILDS.builds[0], 'A default build');

const meta = {
  title: 'Shell/WarframeTab',
  component: WarframeTab,
  // The fight conditions dialog's first tab, edge to edge.
  decorators: [
    (Story) => (
      <div className={band} style={{ display: 'flex' }}>
        <Story />
      </div>
    ),
  ],
  args: {
    library,
    build: felarx,
    gains: { byId: new Map([['arcane-arachne', '+25%']]) },
    onChange: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [build, setBuild] = useState(args.build);
      return (
        <WarframeTab
          {...args}
          build={build}
          onChange={(next) => {
            setBuild(next);
            args.onChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof WarframeTab>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Nothing on yet: an aura, two arcanes and five shards to pick, and the stats a bare build hasn't set. */
export const Empty: Story = {};

/**
 * Corrosive Projection and Arcane Arachne, each card with its rank, and Arachne's gain; four shards,
 * two of them the same; stats set; both Vigilante pieces worn.
 */
export const Equipped: Story = {
  args: {
    build: {
      ...felarx,
      build: {
        ...felarx.build,
        abilityStrength: 1.45,
        player: { health: 370, armor: 240, energy: 150, maxEnergy: 150 },
      },
      warframe: {
        aura: { moduleId: 'corrosive-projection', rank: 5 },
        arcane1: { moduleId: 'arcane-arachne', rank: 5 },
        shard1: { moduleId: 'tauforged-violet-shard-primary-electricity', rank: 0 },
        shard2: { moduleId: 'tauforged-violet-shard-primary-electricity', rank: 0 },
        shard3: { moduleId: 'crimson-shard-primary-status-chance', rank: 0 },
        shard4: { moduleId: 'azure-shard-other', rank: 0 },
      },
      pieces: [{ moduleId: 'vigilante-pursuit' }, { moduleId: 'vigilante-vigor' }],
    },
  },
};
