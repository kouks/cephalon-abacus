import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { engineNow } from '@/testing/engine';
import { showcaseRun, showcaseRuns } from '@/testing/showcase';

import { LandingPage } from './LandingPage';

const meta = {
  title: 'Landing/LandingPage',
  component: LandingPage,
  parameters: { layout: 'fullscreen' },
  args: {
    // The showcase's fight, fought once for every story, rather than again on each render.
    engine: {
      ...engineNow,
      simulate: () => Promise.resolve({ status: 'simulated', result: showcaseRuns }),
      sampleRun: () => Promise.resolve({ status: 'simulated', result: showcaseRun }),
    },
    onStart: fn(),
  },
} satisfies Meta<typeof LandingPage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The page on the showcase's real fight, the library's counts and the in-game tests. */
export const Default: Story = {};

/** While the library loads. */
export const Loading: Story = {
  args: { engine: { ...engineNow, library: () => new Promise(() => undefined) } },
};
