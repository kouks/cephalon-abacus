import type { Meta, StoryObj } from '@storybook/react-vite';

import { showcaseShot } from '@/testing/showcase';

import { ShotShowcase } from './ShotShowcase';

const meta = {
  title: 'Landing/ShotShowcase',
  component: ShotShowcase,
  args: { shot: showcaseShot },
} satisfies Meta<typeof ShotShowcase>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A shot of the showcase fight's median run, its yellow head pellet picked. */
export const Default: Story = {};

/** While the Worker fights the run. */
export const Waiting: Story = { args: { shot: undefined } };
