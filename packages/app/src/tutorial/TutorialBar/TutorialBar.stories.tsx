import type { Meta, StoryObj } from '@storybook/react-vite';

import { TutorialBar } from './TutorialBar';

const meta = {
  title: 'Tutorial/TutorialBar',
  component: TutorialBar,
  parameters: { layout: 'fullscreen' },
  args: {
    tutorial: { isOn: true, passed: ['done', 'done'] },
    seen: {
      mods: 0,
      hasArcane: false,
      hasConditionals: false,
      isConditionalSet: false,
      hasBuff: false,
      isMonteCarlo: true,
      hasRuns: false,
      targetDialog: 'unseen',
      pickedRun: 'unseen',
      openShot: 'unseen',
    },
    onChange: () => undefined,
  },
} satisfies Meta<typeof TutorialBar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A step to do, which Skip step passes undone. */
export const ToDo: Story = {};

/** A step to do with nothing to do it with: it says so, and Next passes it. */
export const NothingToDo: Story = {
  args: { tutorial: { isOn: true, passed: ['done', 'done', 'done', 'done', 'done'] } },
};

/** A step to read, two before it skipped: they keep an empty pip. */
export const ToRead: Story = {
  args: {
    tutorial: {
      isOn: true,
      passed: [
        ...(['done', 'done', 'done', 'done', 'skipped'] as const),
        ...(['skipped', 'done', 'done', 'done', 'done'] as const),
      ],
    },
  },
};
