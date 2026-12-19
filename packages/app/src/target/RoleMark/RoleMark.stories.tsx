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
