import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { must } from '@abacus/data/assert';
import type { SimulationResult } from '@abacus/engine';

import { simulateNow } from '@/engine/evaluateNow';
import { GUN_WORDS } from '@/format/attackWords';
import { picksOf } from '@/sample/picks';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';
import { scenarioOf } from '@/testing/scenario';

import { ShotPanel } from './ShotPanel';

const panelOf = (fight: SimulationResult, shot: number) =>
  must(
    picksOf({
      fight,
      words: GUN_WORDS,
      library,
      window: undefined,
      picked: { graph: 'g', bar: '', shot },
      onPick: fn(),
    })('g').panel,
    'No such shot',
  );

/** Soma Prime, which fires three shots in a bar of 0.2 s. */
const soma = simulateNow(
  { ...scenarioOf({ weaponId: 'soma-prime' }), duration: 20, mode: 'montecarlo', runs: 1, run: 0 },
  library,
);

const meta = {
  title: 'Breakdown/ShotPanel',
  component: ShotPanel,
  args: panelOf(felarxMedianRun, 5),
} satisfies Meta<typeof ShotPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Shot 5 of the Felarx run: its pellets, each a crit tier the run drew, and what it dealt in all. */
export const Drawn: Story = {};

/** The run's first shot: there is none before it, and the button says so. */
export const FirstShot: Story = { args: panelOf(felarxMedianRun, 1) };

/** The second of a bar's three shots: the arrows step through them (ABA-308). */
export const OneOfThree: Story = { args: panelOf(soma, 32) };

/** In expected value a pellet is a mix of crit tiers and parts, and a status how likely. */
export const ExpectedValue: Story = { args: panelOf(felarxExpected, 5) };
