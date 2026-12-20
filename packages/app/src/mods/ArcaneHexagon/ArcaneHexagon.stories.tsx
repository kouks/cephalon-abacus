import type { Meta, StoryObj } from '@storybook/react-vite';

import { library, moduleOf } from '@/testing/library';
import { Icon } from '@/ui/Icon/Icon';

import { ArcaneHexagon } from './ArcaneHexagon';

const meta = {
  title: 'Mods/ArcaneHexagon',
  component: ArcaneHexagon,
  args: { mod: moduleOf('primary-merciless') },
} satisfies Meta<typeof ArcaneHexagon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const BelowMaxRank: Story = { args: { rank: 2 } };

/** An empty slot's: the same size, so filling it moves nothing. */
export const Empty: Story = {
  render: () => (
    <ArcaneHexagon>
      <Icon name="plus" />
    </ArcaneHexagon>
  ),
};

/** Every arcane in the library, to see which mark and amount each has. */
export const All: Story = {
  render: () => (
    <ul
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, 136px)',
        gap: 16,
        margin: 0,
        padding: 0,
        listStyle: 'none',
        fontSize: 12,
        textAlign: 'center',
      }}
    >
      {[...library.modules.values()]
        .filter(({ kind }) => kind === 'arcane')
        .map((mod) => (
          <li key={mod.id} style={{ display: 'grid', justifyItems: 'center', gap: 4 }}>
            <ArcaneHexagon mod={mod} />
            {mod.name}
          </li>
        ))}
    </ul>
  ),
};
