import type { Meta, StoryObj } from '@storybook/react-vite';

import { ErrorList } from './ErrorList';

const meta = {
  title: 'Feedback/ErrorList',
  component: ErrorList,
  args: { errors: ['Not JSON: Unexpected token'] },
} satisfies Meta<typeof ErrorList>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One thing went wrong. */
export const One: Story = {};

/** Several, a line each. */
export const Several: Story = {
  args: {
    errors: [
      'user/mods/mods.json: items.0.name: Expected a string',
      'Saved, but no slot is free to equip it',
    ],
  },
};
