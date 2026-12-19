import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';
import type { SimulationResult } from '@abacus/engine';

import { enemiesOf } from '@/sample/enemies';
import { groupExpected, groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { EnemiesView } from './EnemiesView';

const of = (fight: SimulationResult) => must(enemiesOf(fight, library), 'It fought a group');

const meta = {
  title: 'Shell/EnemiesView',
  component: EnemiesView,
  args: { enemies: of(groupMedianRun) },
} satisfies Meta<typeof EnemiesView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One enemy lived: it comes last, with no number on the map. */
export const OneLived: Story = { args: { run: 'Run 1' } };

/** Expected value: one layout, no run's own. */
export const Expected: Story = { args: { enemies: of(groupExpected) } };
