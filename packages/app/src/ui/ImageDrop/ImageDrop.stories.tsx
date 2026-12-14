import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { ImageDrop } from './ImageDrop';

const meta = {
  title: 'Feedback/ImageDrop',
  component: ImageDrop,
  args: { title: 'Paste a screenshot of the riven', onImage: fn() },
} satisfies Meta<typeof ImageDrop>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Drop an image on it, choose one, or paste one anywhere on the page: the action logs it. */
export const Default: Story = {};

export const Reading: Story = { args: { isReading: true } };

export const CouldNotRead: Story = {
  args: { error: 'No riven stats in it: is it a riven’s card?' },
};

/** At the import dialog's width, where the way to give one wraps under the title. */
export const InTheImport: Story = {
  args: { title: 'Paste the screenshot' },
  decorators: [
    (Story) => (
      <div style={{ width: '20rem' }}>
        <Story />
      </div>
    ),
  ],
};
