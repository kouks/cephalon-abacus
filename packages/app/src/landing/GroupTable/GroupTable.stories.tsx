import type { Meta, StoryObj } from '@storybook/react-vite';

import { groupRowsOf } from '@/landing/showcase';
import { library } from '@/testing/library';

import { GroupTable } from './GroupTable';

const meta = {
  title: 'Landing/GroupTable',
  component: GroupTable,
  args: { name: 'Large room · Grineer · level 150', rows: groupRowsOf(library) },
} satisfies Meta<typeof GroupTable>;

export default meta;

/** The battle group the landing page shows, until the engine fights several enemies at once. */
export const Default: StoryObj<typeof meta> = {};
