import { must } from '@abacus/data/assert';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { engineNow } from '@/testing/engine';
import { felarxFight } from '@/testing/fight';
import { STEPS } from '@/tutorial/steps';

import { DEFAULT_BUILDS } from '../builds';
import { TutorialEnd } from './TutorialEnd';

const nothing = () => undefined;

const meta = {
  title: 'Shell/TutorialEnd',
  component: TutorialEnd,
  args: {
    engine: engineNow,
    screen: {
      shown: must(DEFAULT_BUILDS.builds[0], 'The screen starts with a build'),
      scenario: felarxFight,
      attacks: undefined,
      run: { fight: undefined, fightScenario: felarxFight, isFightOutOfDate: false },
    },
    tutorial: { isOn: false, passed: STEPS.map(() => 'done' as const) },
    next: [
      { label: 'Compare it with another build', onPress: nothing },
      { label: 'Import a build from a screenshot', onPress: nothing },
      { label: 'Share it', onPress: nothing },
    ],
    onClose: nothing,
  },
} satisfies Meta<typeof TutorialEnd>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every step done, a modded Felarx beside a bare one. */
export const Complete: Story = {};

/** Half the steps skipped, and the screen's own fight still running. */
export const SomeSkipped: Story = {
  args: {
    tutorial: {
      isOn: false,
      passed: STEPS.map((_, index) => (index % 4 === 0 ? ('skipped' as const) : ('done' as const))),
    },
    screen: {
      ...meta.args.screen,
      run: { fight: undefined, fightScenario: undefined, isFightOutOfDate: false },
    },
  },
};
