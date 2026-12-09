import type { Meta, StoryObj } from '@storybook/react-vite';

import { Foundations } from './Foundations';

const meta = {
  title: 'Foundations',
  component: Foundations,
} satisfies Meta<typeof Foundations>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Colours: Story = { args: { section: 'colour' } };

export const ModRarities: Story = { args: { section: 'rarity' } };

export const Type: Story = { args: { section: 'type' } };

export const Spacing: Story = { args: { section: 'space' } };
