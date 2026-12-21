import type { Meta, StoryObj } from '@storybook/react-vite';

import { browserStorage } from '@/sample/stored';
import { engineNow } from '@/testing/engine';
import { saveTutorial } from '@/tutorial/storedTutorial';
import { NOT_STARTED } from '@/tutorial/tutorial';

import { BuildScreen } from './BuildScreen';

const meta = {
  title: 'Shell/BuildScreen',
  component: BuildScreen,
  args: { engine: engineNow },
  parameters: { layout: 'fullscreen' },
  // Its offer is a dialog over the screen until it is answered: a story of its own.
  beforeEach: () => {
    saveTutorial(browserStorage(), NOT_STARTED);
  },
} satisfies Meta<typeof BuildScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The app's home: a bare Felarx against the neutral dummy, over 200 Monte Carlo runs. */
export const Default: Story = {};

/** While the library is on its way from the Worker. */
export const Loading: Story = {
  args: { engine: { ...engineNow, library: () => new Promise(() => undefined) } },
};
