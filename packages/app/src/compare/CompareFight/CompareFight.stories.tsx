import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { groupColumns, groupFights } from '@/testing/comparedGroup';
import { fiveFights, threeExpected, twoAlike } from '@/testing/comparedFights';
import { sixCompared } from '@/testing/comparison';

import { CompareSheet } from '../CompareSheet/CompareSheet';
import { CompareFight, type CompareFightProps } from './CompareFight';

/** The fight's rows in the sheet, as the Compare tab shows them, its groups and all. */
const InSheet = (props: CompareFightProps) => {
  const builds = props.isGroup === true ? groupColumns : sixCompared.slice(0, props.builds.length);
  return (
    <CompareSheet
      builds={builds}
      baseline="1"
      onBaseline={fn()}
      onOpen={fn()}
      fight={<CompareFight {...props} />}
    />
  );
};

const meta = {
  title: 'Compare/CompareFight',
  component: CompareFight,
  render: InSheet,
  args: { builds: fiveFights, end: 30 },
} satisfies Meta<typeof CompareFight>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Five builds over 20 Monte Carlo runs each against a level 90 Heavy Gunner: two never kill it. */
export const MonteCarlo: Story = {};

/** Three in expected value: one fight each, a bead alone where it kills. */
export const ExpectedValue: Story = { args: { builds: threeExpected } };

/** Two builds that do the same damage: one letter for both where their lines end. */
export const Alike: Story = { args: { builds: twoAlike } };

/** The builds changed since, and the fights wait for Run. */
export const OutOfDate: Story = { args: { isOutOfDate: true } };

/** The fights of older settings, kept while the new ones are fought. */
export const Updating: Story = { args: { isStale: true } };

/** Two builds at a battle group: one clears it, and one doesn't. */
export const BattleGroup: Story = { args: { builds: groupFights, end: 15, isGroup: true } };
