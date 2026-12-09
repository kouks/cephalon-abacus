import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { SearchField } from './SearchField';

const meta = {
  title: 'Controls/SearchField',
  component: SearchField,
  args: { label: 'Search mods' },
} satisfies Meta<typeof SearchField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

/** Type in it to see the clear button; Escape clears it too. */
export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('serration');
  },
};

export const Invalid: Story = { args: { errorMessage: 'No mod has that name' } };

export const Disabled: Story = { args: { disabledReason: 'Pick a weapon first' } };
