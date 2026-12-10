import type { Meta, StoryObj } from '@storybook/react-vite';

import { DAMAGE_ICONS } from '../damageIcons';
import { DamageTypeIcon } from './DamageTypeIcon';

const meta = {
  title: 'Damage/DamageTypeIcon',
  component: DamageTypeIcon,
  args: { type: 'heat' },
} satisfies Meta<typeof DamageTypeIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Heat: Story = {};

/** Every mark, each beside its id. */
export const Every: Story = {
  render: () => (
    <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 10rem)', gap: 12, padding: 0 }}>
      {Object.keys(DAMAGE_ICONS).map((type) => (
        <li key={type} style={{ listStyle: 'none', display: 'flex', gap: 8 }}>
          <DamageTypeIcon type={type} />
          {type}
        </li>
      ))}
    </ul>
  ),
};
