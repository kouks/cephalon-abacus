import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import type { SimulationResult } from '@abacus/engine';

import { GUN_WORDS } from '@/format/attackWords';
import type { Range } from '@/graphs/time';
import { DEFAULT_LOG_KINDS, logOf } from '@/sample/eventLog';
import type { LogKind } from '@/sample/eventRows';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { EventsView } from './EventsView';

type Args = {
  readonly fight: SimulationResult;
  readonly window?: Range;
  readonly kinds?: readonly LogKind[];
};

/** The view with its window and kinds kept, as the sample run keeps them. */
const Events = ({ fight, window: initial, kinds: first = DEFAULT_LOG_KINDS }: Args) => {
  const [window, setWindow] = useState(initial);
  const [kinds, setKinds] = useState(first);
  return (
    <EventsView
      words={GUN_WORDS}
      fight={fight}
      library={library}
      log={logOf({ fight, library, words: GUN_WORDS }, window)}
      {...(window && { window })}
      onWindow={setWindow}
      shown={['reload', 'kill', 'incarnon', 'death']}
      kinds={kinds}
      onToggleKind={(kind, isShown) =>
        setKinds(isShown ? [...kinds, kind] : kinds.filter((each) => each !== kind))
      }
    />
  );
};

const meta = {
  title: 'Shell/EventsView',
  component: EventsView,
  args: {
    fight: felarxMedianRun,
    library,
    log: logOf({ fight: felarxMedianRun, library, words: GUN_WORDS }),
    words: GUN_WORDS,
    onWindow: fn(),
    shown: [],
    kinds: DEFAULT_LOG_KINDS,
    onToggleKind: fn(),
  },
  render: ({ fight, window, kinds }) => (
    <Events fight={fight} kinds={kinds} {...(window && { window })} />
  ),
} satisfies Meta<typeof EventsView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx's median run, whole: its shots, stacks running out, Galvanized stacks and reloads. */
export const WholeRun: Story = {};

/** A window with every kind of event, Bleed's ticks too: the reload's end, shots, buffs, stacks and ticks. */
export const EveryKind: Story = {
  args: {
    window: { from: 5.5, until: 7.5 },
    kinds: [...DEFAULT_LOG_KINDS, 'ticks:bleed'],
  },
};

/** The same fight in expected value: pellets and stacks as likely as each. */
export const ExpectedValue: Story = { args: { fight: felarxExpected } };

/** A battle group's run: each new target and kill by its enemy's name. */
export const Group: Story = { args: { fight: groupMedianRun } };
