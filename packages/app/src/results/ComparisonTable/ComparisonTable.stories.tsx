import type { Scenario } from '@abacus/data/schema/scenario';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { GUN_WORDS } from '@/format/attackWords';
import { felarxFight } from '@/testing/fight';
import { resultsOf } from '@/testing/results';

import { metricsOf } from '../results';
import { ComparisonTable } from './ComparisonTable';

const withMod = (moduleId: string): Scenario => ({
  ...felarxFight,
  build: { ...felarxFight.build, modules: [...felarxFight.build.modules, { moduleId }] },
});

const buildOf = (id: string, label: string, scenario: Scenario) => {
  const short = id.toUpperCase();
  const { result, fight } = resultsOf(scenario);
  return {
    id,
    label: `${short} · ${label}`,
    short,
    metrics: metricsOf(result, { fight, words: GUN_WORDS }),
  };
};

const builds = [
  buildOf('a', 'Felarx', felarxFight),
  buildOf('b', 'Primed Ravage', withMod('primed-ravage')),
  buildOf('c', 'Incendiary Coat', withMod('incendiary-coat')),
];

const meta = {
  title: 'Results/ComparisonTable',
  component: ComparisonTable,
  args: { builds, baseline: 'a' },
} satisfies Meta<typeof ComparisonTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx at a level 70 Heavy Gunner, and two builds with one mod more, against it. */
export const AgainstA: Story = {};

/** The same builds against B. */
export const AgainstB: Story = { args: { baseline: 'b' } };
