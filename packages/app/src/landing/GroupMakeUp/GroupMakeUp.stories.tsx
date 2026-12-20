import type { Meta, StoryObj } from '@storybook/react-vite';

import { GroupMakeUp } from './GroupMakeUp';

const meta = {
  title: 'Landing/GroupMakeUp',
  component: GroupMakeUp,
  args: {
    makeUp: [
      { role: 'eximus', words: '2 Eximus' },
      { role: 'heavy', words: '5 heavy' },
      { role: 'fodder', words: '11 others' },
    ],
  },
} satisfies Meta<typeof GroupMakeUp>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Grineer: Story = {};
