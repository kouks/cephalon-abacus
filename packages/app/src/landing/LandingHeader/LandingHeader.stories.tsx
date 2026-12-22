import type { Meta, StoryObj } from '@storybook/react-vite';

import { LinkButton } from '@/ui/LinkButton/LinkButton';

import { LandingHeader } from './LandingHeader';

const meta = {
  title: 'Landing/LandingHeader',
  component: LandingHeader,
  args: { version: 'Update 44, Hotfix 44.1.4.1' },
} satisfies Meta<typeof LandingHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A guide's, with a link to the app in the version's place (ABA-651). */
export const OnAGuide: Story = {
  args: { version: undefined, children: <LinkButton href="/">Open the app</LinkButton> },
};
