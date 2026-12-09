import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';

import { enemyOptions, factionOptions } from '../target';
import { SearchList } from './SearchList';

const meta = {
  title: 'Target/SearchList',
  component: SearchList,
  args: { label: 'Factions', options: factionOptions(library), onSelect: fn() },
} satisfies Meta<typeof SearchList>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every faction with an enemy, and how many it has. */
export const Factions: Story = { args: { selected: 'grineer' } };

/** Corpus enemies, an Eximus or a boss with its badge. */
export const Enemies: Story = {
  args: { label: 'Enemies', options: enemyOptions(library, 'corpus') },
};
