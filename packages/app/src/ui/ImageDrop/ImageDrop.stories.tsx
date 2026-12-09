import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { ImageDrop } from './ImageDrop';

const meta = {
  title: 'Feedback/ImageDrop',
  component: ImageDrop,
  args: { title: 'Drop a screenshot of the arsenal', onImage: fn() },
} satisfies Meta<typeof ImageDrop>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Drop an image on it, choose one, or paste one anywhere on the page: the action logs it. */
export const Default: Story = {};

export const Reading: Story = { args: { isReading: true } };

export const CouldNotRead: Story = {
  args: { error: "Couldn't find any mods in it. Take one of the whole arsenal, mods showing." },
};
