import type { Meta, StoryObj } from '@storybook/react-vite';

import { Logo } from './Logo';

const meta = {
  title: 'Controls/Logo',
  component: Logo,
  args: { size: 28 },
} satisfies Meta<typeof Logo>;

export default meta;

type Story = StoryObj<typeof meta>;

/** As the landing page's header has it. */
export const Header: Story = {};

/** As the build screen's top bar has it. */
export const TopBar: Story = { args: { size: 20 } };

export const Large: Story = { args: { size: 176 } };
