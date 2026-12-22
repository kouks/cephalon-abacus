import type { Meta, StoryObj } from '@storybook/react-vite';

import { GuideIndex } from './GuideIndex';

const meta = {
  title: 'Guides/GuideIndex',
  component: GuideIndex,
  // Prose, as the boards set it: a blurb names Viral without its mark.
  parameters: { layout: 'fullscreen', damageMarks: false },
} satisfies Meta<typeof GuideIndex>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
