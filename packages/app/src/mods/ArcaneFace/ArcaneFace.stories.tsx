import type { Meta, StoryObj } from '@storybook/react-vite';

import { moduleOf } from '@/testing/library';

import { ModCard } from '../ModCard/ModCard';
import { ArcaneFace } from './ArcaneFace';

const meta = {
  title: 'Mods/ArcaneFace',
  component: ArcaneFace,
  args: { mod: moduleOf('primary-merciless'), rank: 5 },
} satisfies Meta<typeof ArcaneFace>;

export default meta;

type Story = StoryObj<typeof meta>;

/** On its card, which gives it its colours, by rarity: Common to Legendary. */
export const ByRarity: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {['arcane-tempo', 'arcane-velocity', 'primary-merciless', 'melee-duplicate'].map((id) => (
        <ModCard key={id} mod={moduleOf(id)} />
      ))}
    </div>
  ),
};

/** Its longest texts, and the one with no amount. */
export const LongText: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {['primary-debilitate', 'arcane-thermodynamic', 'primary-plated-round'].map((id) => (
        <ModCard key={id} mod={moduleOf(id)} />
      ))}
    </div>
  ),
};

/** Collapsed with its rank's − and + and its gain, at a slot's width and the narrowest. */
export const InASlot: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: '204px 152px', gap: 12, padding: 80 }}>
      {['primary-merciless', 'arcane-primary-charger'].map((id) => (
        <div key={id} style={{ width: '100%' }}>
          <ModCard
            mod={moduleOf(id)}
            rank={4}
            gain="+31%"
            isCollapsible
            onRankChange={() => undefined}
          />
        </div>
      ))}
    </div>
  ),
};
