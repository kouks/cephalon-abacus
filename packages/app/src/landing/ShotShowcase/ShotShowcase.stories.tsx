import type { Meta, StoryObj } from '@storybook/react-vite';

import { library } from '@/testing/library';

import { SHOWCASE_RUN, showcaseShotOf } from '../showcase';

import { ShotShowcase } from './ShotShowcase';

const meta = {
  title: 'Landing/ShotShowcase',
  component: ShotShowcase,
  args: { shot: showcaseShotOf(SHOWCASE_RUN, library) },
} satisfies Meta<typeof ShotShowcase>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A shot of the showcase fight's median run, its yellow head pellet picked. */
export const Default: Story = {};

/** While the library loads. */
export const Waiting: Story = { args: { shot: undefined } };
