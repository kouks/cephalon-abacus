import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import type { SimulationResult } from '@abacus/engine';

import { type AttackWords, GUN_WORDS, MELEE_WORDS } from '@/format/attackWords';
import { simulateNow } from '@/engine/evaluateNow';
import { EVENT_KINDS, type EventKind } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { DEFAULT_GROUPS, type Group, lanesOf } from '@/sample/timelineLanes';
import { felarxFight, gram } from '@/testing/fight';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { TimelineView } from './TimelineView';

/** Felarx out of its Incarnon form: a gun with Galvanized buffs and the statuses it inflicts. */
const plainGun = simulateNow(
  { ...felarxFight, build: { ...felarxFight.build, incarnonForm: false } },
  library,
);

/** The same gun with Roar, and Arcane Avenger held at its one stack: both on all fight (ABA-427). */
const buffedGun = simulateNow(
  {
    ...felarxFight,
    build: {
      ...felarxFight.build,
      incarnonForm: false,
      modules: [...felarxFight.build.modules, { moduleId: 'roar' }, { moduleId: 'arcane-avenger' }],
      conditionals: {
        all: 'off',
        overrides: [{ sourceId: 'arcane-avenger', trigger: 'onDamaged', state: 'on' }],
      },
    },
  },
  library,
);

type Args = {
  readonly fight: SimulationResult;
  readonly groups?: readonly Group[];
  readonly words: AttackWords;
  readonly weapon: string;
};

/** The view with its window, events and groups kept, as the sample run keeps them. */
const Timeline = ({ fight, groups: initial = DEFAULT_GROUPS, words, weapon }: Args) => {
  const [window, setWindow] = useState<Range>();
  const [groups, setGroups] = useState(initial);
  const [pinned, setPinned] = useState<number>();
  const [shown, setShown] = useState(Object.keys(EVENT_KINDS) as EventKind[]);
  return (
    <TimelineView
      words={words}
      fight={fight}
      library={library}
      lanes={lanesOf(fight, library, { weapon, window, words, pinned })}
      onPin={setPinned}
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
  render: ({ fight, groups, words, lanes }) => (
    <Timeline fight={fight} groups={groups} words={words} weapon={lanes.weapon.label} />
  ),
} satisfies Meta<typeof TimelineView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A gun with buffs and statuses: Galvanized stacks earned by kills, and the procs on a Heavy Gunner. */
export const Gun: Story = { args: { fight: plainGun } };

/** Buffs on all fight under those that earn stacks: Roar, and Arcane Avenger as Fight conditions sets it. */
export const OnAllFight: Story = { args: { fight: buffedGun } };

/** An Incarnon weapon: Felarx's median run, a reload, and the form from its swap to the kill. */
export const Incarnon: Story = {};

/** The same fight in expected value, its stacks and procs as likely as each. */
export const ExpectedValue: Story = { args: { fight: felarxExpected } };

/** Every group on, the layers too. */
export const Layers: Story = { args: { groups: ['weapon', 'buffs', 'debuffs', 'layers'] } };

/** A melee weapon: Gram Prime's swings, and its combo counter under them (ABA-385). */
export const Melee: Story = {
  args: {
    fight: gram.fight,
    words: MELEE_WORDS,
    lanes: lanesOf(gram.fight, library, { weapon: 'Gram Prime', words: MELEE_WORDS }),
  },
};

/** A battle group: a row for each enemy, and the statuses on its target, or on the enemy pinned (ABA-602). */
export const BattleGroup: Story = { args: { fight: groupMedianRun } };

/** Every group off. */
export const NoRows: Story = { args: { groups: [] } };
