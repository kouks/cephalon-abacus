import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { browserStorage } from '@/sample/stored';
import { addBuild, DEFAULT_BUILDS } from '@/shell/builds';
import { BUILDS_KEY, saveBuilds } from '@/shell/savedBuilds';
import { engineNow } from '@/testing/engine';
import { weaponOf } from '@/testing/library';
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
    onOpen: fn(),
  },
} satisfies Meta<typeof LandingPage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The page on the showcase's real fight, the library's counts and the in-game tests. */
export const Default: Story = {};

/** While the library loads. It keeps the meta's showcase fight, which is slow to fight again. */
export const Loading: Story = {
  args: { engine: { ...meta.args.engine, library: () => new Promise(() => undefined) } },
};

/** With builds kept: the build screen's bar and their tabs, each opening the build screen on it. */
export const WithBuilds: Story = {
  beforeEach: () => {
    saveBuilds(browserStorage(), addBuild(DEFAULT_BUILDS, weaponOf('laetum')));
    return () => {
      browserStorage()?.removeItem(BUILDS_KEY);
    };
  },
};
