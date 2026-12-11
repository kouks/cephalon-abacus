import type { Meta, StoryObj } from '@storybook/react-vite';

import { LandingHeader } from './LandingHeader';

const meta = {
  title: 'Landing/LandingHeader',
  component: LandingHeader,
  args: { version: 'Update 44, Hotfix 44.1.4.1' },
} satisfies Meta<typeof LandingHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
