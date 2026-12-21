import type { Meta, StoryObj } from '@storybook/react-vite';

import { NOT_STARTED } from '../tutorial';
import { Pips } from './Pips';

const meta = { title: 'Tutorial/Pips', component: Pips } satisfies Meta<typeof Pips>;

export default meta;

type Story = StoryObj<typeof meta>;

/** None done, as it is offered. */
export const NotStarted: Story = { args: { tutorial: NOT_STARTED } };

/** The fourth step on, the third skipped: it keeps an empty pip. */
export const Under: Story = {
  args: { tutorial: { isOn: true, passed: ['done', 'done', 'skipped'] } },
};
