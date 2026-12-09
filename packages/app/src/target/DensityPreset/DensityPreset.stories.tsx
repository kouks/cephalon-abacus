import type { Meta, StoryObj } from '@storybook/react-vite';

import { DensityPreset } from './DensityPreset';

const meta = {
  title: 'Target/DensityPreset',
  component: DensityPreset,
  args: { name: 'Hallway', makeUp: '16 enemies in a line · 4 Eximus · 4 m apart', layout: 'line' },
} satisfies Meta<typeof DensityPreset>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Hallway: Story = {};

export const LargeRoom: Story = {
  args: {
    name: 'Large room',
    makeUp: '18 enemies spread out · 3 Eximus · 1 rare',
    layout: 'spread',
  },
};

export const OpenLandscape: Story = {
  args: { name: 'Open landscape', makeUp: '30 enemies in packs · 4 Eximus', layout: 'packs' },
};

export const DefenseWave: Story = {
  args: { name: 'Defense wave', makeUp: '24 enemies in waves of 8', layout: 'waves' },
};

export const BossAndAdds: Story = {
  args: { name: 'Boss and adds', makeUp: '1 boss · 10 adds', layout: 'boss' },
};
