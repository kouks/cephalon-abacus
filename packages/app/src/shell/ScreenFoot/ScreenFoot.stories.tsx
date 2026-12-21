import { must } from '@abacus/data/assert';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { engineNow } from '@/testing/engine';
import { library } from '@/testing/library';
import { memoryStorage } from '@/testing/storage';
import { saveTutorial } from '@/tutorial/storedTutorial';
import { NOT_STARTED } from '@/tutorial/tutorial';

import { DEFAULT_BUILDS } from '../builds';
import { scenarioOf } from '../sharedWrites';
import { ScreenFoot } from './ScreenFoot';

const shown = must(DEFAULT_BUILDS.builds[0], 'The screen starts with a build');

/** Its offer answered. */
const storage = memoryStorage();
saveTutorial(storage, NOT_STARTED);

const meta = {
  title: 'Shell/ScreenFoot',
  component: ScreenFoot,
  parameters: { layout: 'fullscreen' },
  args: {
    screen: {
      shown,
      scenario: scenarioOf(DEFAULT_BUILDS.shared, shown.build, library),
      attacks: undefined,
      run: { fight: undefined, fightScenario: undefined, isFightOutOfDate: false },
    },
    engine: engineNow,
    storage,
  },
} satisfies Meta<typeof ScreenFoot>;

export default meta;

/** The credits, and Tutorial, which starts the tutorial in a bar under them. */
export const NotStarted: StoryObj<typeof meta> = {};
