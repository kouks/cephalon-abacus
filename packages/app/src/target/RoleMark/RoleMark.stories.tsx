import type { Meta, StoryObj } from '@storybook/react-vite';

import { RoleMark } from './RoleMark';

const meta = {
  title: 'Target/RoleMark',
  component: RoleMark,
  args: { role: 'eximus' },
} satisfies Meta<typeof RoleMark>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Eximus: Story = {};

export const Heavy: Story = { args: { role: 'heavy' } };

export const Other: Story = { args: { role: 'fodder' } };

/** An enemy that was never the target. */
export const Hollow: Story = { args: { role: 'fodder', isHollow: true } };
