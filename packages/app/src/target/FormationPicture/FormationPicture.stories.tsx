import type { Meta, StoryObj } from '@storybook/react-vite';

import { library } from '@/testing/library';

import { FormationPicture } from './FormationPicture';

const meta = {
  title: 'Target/FormationPicture',
  component: FormationPicture,
  args: { formation: 'hallway', library },
} satisfies Meta<typeof FormationPicture>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Hallway: Story = {};

export const SpreadOut: Story = { args: { formation: 'spread' } };

export const Packs: Story = { args: { formation: 'packs' } };

export const Huddle: Story = { args: { formation: 'huddle' } };

export const SingleFile: Story = { args: { formation: 'single-file' } };
