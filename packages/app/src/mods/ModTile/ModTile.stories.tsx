import type { Meta, StoryObj } from '@storybook/react-vite';

import { rarities } from '@/theme/rarities';

import type { Material } from '../cards';
import { ModTile } from './ModTile';

const meta = {
  title: 'Mods/ModTile',
  component: ModTile,
  args: { mod: { name: 'Primed Point Blank', material: 'legendary' } },
  decorators: [(Story) => <div style={{ width: 80 }}>{Story()}</div>],
} satisfies Meta<typeof ModTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A name too long for two lines is cut. */
export const LongName: Story = {
  args: { mod: { name: 'Primed Firestorm of the Long Name', material: 'rare' } },
};

export const Empty: Story = { args: { mod: null } };

/** Each material, named by itself. */
export const Materials: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 80px)', gap: 6 }}>
      {Object.keys(rarities).map((material) => (
        <ModTile key={material} mod={{ name: material, material: material as Material }} />
      ))}
    </div>
  ),
};
