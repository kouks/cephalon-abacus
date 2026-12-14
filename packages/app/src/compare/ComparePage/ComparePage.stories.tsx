import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { comparedState, SIX_PICKS } from '@/testing/comparison';
import { engineNow } from '@/testing/engine';
import { library } from '@/testing/library';

import { ComparePage, type ComparePageProps } from './ComparePage';

/** The page with the state it changes, as the build screen keeps it. */
const Stateful = (props: ComparePageProps) => {
  const [state, setState] = useState(props.state);
  return <ComparePage {...props} state={state} onChange={setState} />;
};

const meta = {
  title: 'Compare/ComparePage',
  component: ComparePage,
  render: Stateful,
  args: {
    engine: engineNow,
    library,
    state: comparedState(SIX_PICKS.slice(0, 3), 'expected'),
    onChange: () => undefined,
    fightWait: 0,
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ComparePage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx three ways in expected value, worked out on the main thread. */
export const ThreeBuilds: Story = {};

/** Six builds, the most: one that never kills the Heavy Gunner, and another weapon. */
export const SixBuilds: Story = { args: { state: comparedState(SIX_PICKS, 'expected') } };
