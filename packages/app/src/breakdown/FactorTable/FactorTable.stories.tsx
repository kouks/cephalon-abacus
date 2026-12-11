import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';

import { shotPanelOf } from '@/testing/breakdowns';
import { felarxMedianRun } from '@/testing/runs';

import { factorTableOf, groupsOf } from '../pellets';
import { FactorTable } from './FactorTable';

const { pellets, nameOf, summary } = shotPanelOf(felarxMedianRun, 5).breakdown;
const groups = groupsOf(pellets, nameOf);
const tableOf = (index: number) =>
  must(factorTableOf(must(groups.at(index), 'No group'), summary.types, nameOf), 'No pellet');

const meta = {
  title: 'Breakdown/FactorTable',
  component: FactorTable,
  args: tableOf(0),
} satisfies Meta<typeof FactorTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The first pellets of shot 5 that landed alike, each factor over the damage so far, and their totals. */
export const First: Story = {};

/** Its last group, of the highest crit tier the shot drew. */
export const Last: Story = { args: tableOf(-1) };
