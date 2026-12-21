import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { browserStorage } from '@/sample/stored';
import { addBuild, DEFAULT_BUILDS } from '@/shell/builds';
import { BUILDS_KEY, saveBuilds } from '@/shell/savedBuilds';
import { engineNow } from '@/testing/engine';
import { weaponOf } from '@/testing/library';

import { LandingPage } from './LandingPage';

const meta = {
  title: 'Landing/LandingPage',
  component: LandingPage,
  parameters: { layout: 'fullscreen' },
  args: {
    // The page fights nothing: its showcase is kept ahead of time (ABA-398).
    engine: engineNow,
    onStart: fn(),
    onOpen: fn(),
  },
} satisfies Meta<typeof LandingPage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The featured builds' labels are as their players typed them. */
const parameters = { damageMarks: false };

/** The page on the showcase's real fight, the library's counts and the in-game tests. */
export const Default: Story = { parameters };

/** While the library loads: the runs are there, the shot waits for its names. */
export const Loading: Story = {
  args: {
    engine: {
      ...meta.args.engine,
      library: () => new Promise(() => undefined),
      keptLibrary: () => undefined,
    },
  },
};

/** With builds kept: the build screen's bar and their tabs, each opening the build screen on it. */
export const WithBuilds: Story = {
  parameters,
  beforeEach: () => {
    saveBuilds(browserStorage(), addBuild(DEFAULT_BUILDS, weaponOf('laetum')));
    return () => {
      browserStorage()?.removeItem(BUILDS_KEY);
    };
  },
};
