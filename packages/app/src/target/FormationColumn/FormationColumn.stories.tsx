import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { FormationColumn } from './FormationColumn';

const meta = {
  title: 'Target/FormationColumn',
  component: FormationColumn,
  args: { group: GROUP, scenario: { ...lancerFight, group: GROUP }, library, onChange: fn() },
} satisfies Meta<typeof FormationColumn>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Hallway: Story = {};
