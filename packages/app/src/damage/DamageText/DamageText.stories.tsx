import type { Meta, StoryObj } from '@storybook/react-vite';

import { DamageText } from './DamageText';

const meta = {
  title: 'Damage/DamageText',
  component: DamageText,
  args: { children: '+90% Heat, and +60% Toxin on a Viral target' },
} satisfies Meta<typeof DamageText>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Elements: Story = {};

/** A status by its own name takes its damage type's mark. */
export const Statuses: Story = { args: { children: 'Head 60% · 10 m · Virus 4 · Ignite 2' } };

/** Blast Radius is a reach, not Blast damage: no mark. */
export const NotDamage: Story = { args: { children: '+24% Blast Radius' } };
