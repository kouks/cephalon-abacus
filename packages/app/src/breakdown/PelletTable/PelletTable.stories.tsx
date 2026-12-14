import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';
import type { SimulationResult } from '@abacus/engine';

import { GUN_WORDS } from '@/format/attackWords';
import { pelletsOf } from '@/sample/shot';
import { shotsOf } from '@/sample/shots';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { PelletTable } from './PelletTable';

const pellets = (fight: SimulationResult, number: number) =>
  pelletsOf(must(shotsOf(fight.trace)[number - 1], 'No such shot'), library);

const meta = {
  title: 'Breakdown/PelletTable',
  component: PelletTable,
  args: { label: 'Pellets of shot 5', words: GUN_WORDS, pellets: pellets(felarxMedianRun, 5) },
} satisfies Meta<typeof PelletTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Each pellet's hit as a bar, its crit tier, its damage by type, and the statuses it inflicted. */
export const Drawn: Story = {};

/** In expected value, with no crit tier of its own, and each status as how likely. */
export const ExpectedValue: Story = { args: { pellets: pellets(felarxExpected, 5) } };
