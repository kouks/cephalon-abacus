import type { Meta, StoryObj } from '@storybook/react-vite';

import { GUN_WORDS } from '@/format/attackWords';
import { weaponLaneOf } from '@/sample/lanes';
import { felarx } from '@/testing/fight';
import { felarxMedianRun } from '@/testing/runs';

import { WeaponLane } from './WeaponLane';

const meta = {
  title: 'Graphs/WeaponLane',
  component: WeaponLane,
  args: { ...weaponLaneOf(felarxMedianRun, 'Felarx', GUN_WORDS), end: felarxMedianRun.lasted },
} satisfies Meta<typeof WeaponLane>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Two magazines, a reload between them, and the Incarnon form along the foot from its swap. */
export const Magazines: Story = {};

/** One magazine over the whole run: no reload. */
export const OneMagazine: Story = {
  args: { ...weaponLaneOf(felarx.fight, 'Felarx', GUN_WORDS), end: felarx.fight.lasted },
};

/** A window of the run: the reload and the second magazine. */
export const Window: Story = { args: { start: 3, end: 8 } };
