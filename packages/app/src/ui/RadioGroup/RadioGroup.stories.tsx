import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';

import { RadioGroup } from './RadioGroup';

const meta = {
  title: 'Controls/RadioGroup',
  component: RadioGroup,
  args: {
    label: 'Layer the hits meet',
    defaultValue: 'health',
    options: [
      { id: 'overguard', label: 'Overguard' },
      { id: 'shield', label: 'Shields' },
      { id: 'health', label: 'Health' },
    ],
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Vertical: Story = {};

export const Horizontal: Story = { args: { orientation: 'horizontal' } };

export const FocusVisible: Story = {
  play: async () => {
    await userEvent.tab();
  },
};

export const Invalid: Story = { args: { errorMessage: 'This enemy has no Overguard' } };

export const Disabled: Story = {
  args: { disabledReason: 'A fight takes the layers as they come' },
};

/** Each option's detail after its label, muted: a stance's combos, by input and name. */
export const WithDetails: Story = {
  args: {
    label: 'Combo',
    defaultValue: 'forward',
    options: [
      { id: 'neutral', label: 'Neutral', detail: 'Crowd Fall' },
      { id: 'forward', label: 'Forward', detail: 'Broken Bull' },
      { id: 'block', label: 'Block', detail: 'Drifting Stampede' },
    ],
  },
};
