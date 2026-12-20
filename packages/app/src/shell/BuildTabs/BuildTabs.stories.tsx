import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';

import type { BuildTab, ComparisonTab } from '../buildTabs';
import { movedIn } from '../tabOrder';
import { BuildTabs, type BuildTabsProps } from './BuildTabs';

/** Opening, adding, moving and labelling done on the story's own state; the rest is logged. */
const Stateful = (args: BuildTabsProps) => {
  const [builds, setBuilds] = useState<readonly BuildTab[]>(args.builds);
  const [comparisons, setComparisons] = useState<readonly ComparisonTab[]>(args.comparisons);
  const [selected, setSelected] = useState(args.selected);
  const relabel = <T extends { readonly id: string }>(
    all: readonly T[],
    id: string,
    label: string,
  ) => all.map((each) => (each.id === id ? { ...each, label } : each));
  return (
    <BuildTabs
      {...args}
      builds={builds}
      comparisons={comparisons}
      selected={selected}
      onSelect={setSelected}
      onAdd={(weaponId, label) => {
        const id = String(Date.now());
        const name = library.weapons.get(weaponId)?.name ?? weaponId;
        setBuilds([...builds, { id, name, label }]);
        setSelected(id);
      }}
      onCompare={(ids, label) => {
        const id = `c${String(Date.now())}`;
        setComparisons([...comparisons, { id, label, builds: ids }]);
        setSelected(id);
      }}
      onMove={(id, to) => {
        setBuilds(movedIn(builds, id, to));
        setComparisons(movedIn(comparisons, id, to));
      }}
      onRename={(id, label) => {
        setBuilds(relabel(builds, id, label));
        setComparisons(relabel(comparisons, id, label));
      }}
    />
  );
};

const meta = {
  title: 'Shell/BuildTabs',
  component: BuildTabs,
  args: {
    builds: [{ id: 'a', name: 'Felarx' }],
    comparisons: [],
    selected: 'a',
    archived: [],
    weapons: [...library.weapons.values()],
    onSelect: fn(),
    onAdd: fn(),
    onCompare: fn(),
    onDuplicate: fn(),
    onMove: fn(),
    onArchive: fn(),
    onRestore: fn(),
    onChangeWeapon: fn(),
    onChangeCompared: fn(),
    onRename: fn(),
    onRemove: fn(),
  },
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof BuildTabs>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One build: it can't be removed, and there is nothing to compare. */
export const OneBuild: Story = {};

/** Three builds and two comparisons, open on the first: the second build and comparison labelled. */
export const Comparing: Story = {
  args: {
    builds: [
      { id: 'a', name: 'Felarx' },
      { id: 'b', name: 'Felarx', label: 'Heat' },
      { id: 'c', name: 'Laetum' },
    ],
    comparisons: [
      { id: 'c4', builds: ['a', 'b', 'c'] },
      { id: 'c5', label: 'Felarx', builds: ['a', 'b'] },
    ],
    selected: 'c4',
  },
  // A build's label is the player's own words, left as typed: no damage marks (ABA-292).
  parameters: { damageMarks: false },
};

const LONG = 'Felarx · Viral, Corrosive vs EFV-5 Jupiter · Viral, Blast vs Corecracker vs Laetum';

/** More than the row holds (ABA-616): the one on screen shows, and the menu has the rest. */
export const Overflowing: Story = {
  args: {
    builds: [
      { id: 'a', name: 'Felarx', label: 'Viral, Corrosive' },
      { id: 'b', name: 'EFV-5 Jupiter', label: 'Viral, Blast' },
      { id: 'c', name: 'Corecracker' },
      { id: 'd', name: 'EFV-5 Jupiter', label: 'Viral, Blast' },
    ],
    comparisons: [
      { id: 'c4', label: LONG, builds: ['a', 'b', 'c', 'd'] },
      { id: 'c5', label: LONG, builds: ['a', 'b', 'c', 'd'] },
      { id: 'c6', label: LONG, builds: ['a', 'b', 'c', 'd'] },
    ],
    selected: 'c6',
  },
  parameters: { damageMarks: false },
};

/** A build and a comparison archived (ABA-490): the archive at the nav's end lists them. */
export const WithArchive: Story = {
  args: { ...Comparing.args, archived: ['c', 'c5'] },
  parameters: { damageMarks: false },
};
