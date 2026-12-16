import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';

import { GUN_WORDS } from '@/format/attackWords';
import { simulateNow } from '@/engine/evaluateNow';
import { shotPanelOf } from '@/testing/breakdowns';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { felarxMedianRun } from '@/testing/runs';

import { factorTableOf, groupsOf } from '../pellets';
import { FactorTable } from './FactorTable';

const tableIn = (fight: typeof felarxMedianRun, index: number, shot = 5) => {
  const { pellets, nameOf } = shotPanelOf(fight, shot).breakdown;
  const group = must(groupsOf(pellets, { nameOf: nameOf, words: GUN_WORDS }).at(index), 'No group');
  return must(factorTableOf(group, { nameOf: nameOf, words: GUN_WORDS }), 'No pellet');
};
const tableOf = (index: number) => tableIn(felarxMedianRun, index);

/** The Felarx with five elements' mods, which make one factor of five modules. */
const ELEMENTS = ['primed-chilling-grasp', 'contagious-spread', 'primed-charged-shell'];
const fiveElements = simulateNow(
  {
    ...felarxFight,
    build: {
      ...felarxFight.build,
      modules: [
        ...felarxFight.build.modules,
        ...[...ELEMENTS, 'atomic-fallout', 'magnetic-strafe'].map((moduleId) => ({ moduleId })),
      ],
    },
  },
  library,
);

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

/** Five elements' mods on one factor: still one line a row, the modules in its name's tooltip. */
export const FiveElements: Story = { args: tableIn(fiveElements, 0, 1) };
