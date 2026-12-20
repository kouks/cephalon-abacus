import { must } from '@abacus/data/assert';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { STEPS } from '../steps';
import type { Outcome } from '../tutorial';
import { TutorialBar } from './TutorialBar';

/** At the step after those passed. */
const after = (...passed: Outcome[]) => ({
  tutorial: { isOn: true, passed },
  step: must(STEPS[passed.length], 'Fewer are passed than there are steps'),
});

const meta = {
  title: 'Tutorial/TutorialBar',
  component: TutorialBar,
  parameters: { layout: 'fullscreen' },
  args: {
    ...after('done', 'done'),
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

/** Offered on a first visit, before any step. */
export const Offered: Story = {
  args: { tutorial: { isOn: false, passed: [] }, step: undefined },
};

/** A step to do, which Skip step passes undone. */
export const ToDo: Story = {};

/** A step to do with nothing to do it with: it says so, and Next passes it. */
export const NothingToDo: Story = {
  args: after('done', 'done', 'done', 'done', 'done'),
};

/** A step to read, two before it skipped: they keep an empty pip. */
export const ToRead: Story = {
  args: after(
    ...(['done', 'done', 'done', 'done', 'skipped'] as const),
    ...(['skipped', 'done', 'done', 'done', 'done'] as const),
  ),
};
