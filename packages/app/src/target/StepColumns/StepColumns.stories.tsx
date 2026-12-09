import type { Meta, StoryObj } from '@storybook/react-vite';

import { StepColumns } from './StepColumns';

const meta = {
  title: 'Target/StepColumns',
  component: StepColumns,
  args: {
    columns: [
      { id: 'one', title: 'First', pick: 'Picked', content: <p>The first column's choices.</p> },
      { id: 'two', title: 'Second', content: <p>The second, open since the first is picked.</p> },
      { id: 'three', title: 'Third', content: <p>Shut until the second is picked.</p> },
    ],
  },
} satisfies Meta<typeof StepColumns>;

export default meta;

/** Two columns open, the first picked, the third still shut. TargetColumns walks real ones. */
export const TwoOpen: StoryObj<typeof meta> = {};
