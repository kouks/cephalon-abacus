import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import type { SimulationResult } from '@abacus/engine';

import { GUN_WORDS } from '@/format/attackWords';
import { simulateNow } from '@/engine/evaluateNow';
import { EVENT_KINDS, type EventKind } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { DEFAULT_GROUPS, type Group, lanesOf } from '@/sample/timelineLanes';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { TimelineView } from './TimelineView';

/** Felarx out of its Incarnon form: a gun with Galvanized buffs and the statuses it inflicts. */
const plainGun = simulateNow(
  { ...felarxFight, build: { ...felarxFight.build, incarnonForm: false } },
  library,
);

type Args = { readonly fight: SimulationResult; readonly groups?: readonly Group[] };

/** The view with its window, events and groups kept, as the sample run keeps them. */
const Timeline = ({ fight, groups: initial = DEFAULT_GROUPS }: Args) => {
  const [window, setWindow] = useState<Range>();
  const [groups, setGroups] = useState(initial);
  const [shown, setShown] = useState(Object.keys(EVENT_KINDS) as EventKind[]);
  return (
    <TimelineView
      words={GUN_WORDS}
      fight={fight}
      library={library}
      lanes={lanesOf(fight, library, { weapon: 'Felarx', window, words: GUN_WORDS })}
      {...(window && { window })}
      onWindow={setWindow}
      shown={shown}
      onToggleKind={(kind, isShown) =>
        setShown(isShown ? [...shown, kind] : shown.filter((each) => each !== kind))
      }
      groups={groups}
      onToggleGroup={(group, isOn) =>
        setGroups(isOn ? [...groups, group] : groups.filter((each) => each !== group))
      }
    />
  );
};

const meta = {
  title: 'Shell/TimelineView',
  component: TimelineView,
  args: {
    words: GUN_WORDS,
    fight: felarxMedianRun,
    library,
    lanes: lanesOf(felarxMedianRun, library, { weapon: 'Felarx', words: GUN_WORDS }),
    onWindow: fn(),
    shown: [],
    onToggleKind: fn(),
    groups: DEFAULT_GROUPS,
    onToggleGroup: fn(),
  },
  render: ({ fight, groups }) => <Timeline fight={fight} groups={groups} />,
} satisfies Meta<typeof TimelineView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A gun with buffs and statuses: Galvanized stacks earned by kills, and the procs on a Heavy Gunner. */
export const Gun: Story = { args: { fight: plainGun } };

/** An Incarnon weapon: Felarx's median run, a reload, and the form from its swap to the kill. */
export const Incarnon: Story = {};

/** The same fight in expected value, its stacks and procs as likely as each. */
export const ExpectedValue: Story = { args: { fight: felarxExpected } };

/** Every group on, the layers too. */
export const Layers: Story = { args: { groups: ['weapon', 'buffs', 'debuffs', 'layers'] } };

/** Every group off. */
export const NoRows: Story = { args: { groups: [] } };
