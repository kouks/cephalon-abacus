import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { library } from '@/testing/library';

import type { BuildTab } from '../buildTabs';
import { BuildTabs } from './BuildTabs';

const meta = {
  title: 'Shell/BuildTabs',
  component: BuildTabs,
  args: {
    builds: [{ id: 'a', name: 'Felarx' }],
    selected: 'a',
    compared: 1,
    weapons: [...library.weapons.values()],
    onSelect: fn(),
    onAdd: fn(),
    onDuplicate: fn(),
    onChangeWeapon: fn(),
    onRename: fn(),
    onRemove: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [builds, setBuilds] = useState<readonly BuildTab[]>(args.builds);
      const [selected, setSelected] = useState(args.selected);
      const add = (build: BuildTab) => {
        const id = String(Date.now());
        setBuilds([...builds, { ...build, id }]);
        setSelected(id);
      };
      return (
        <BuildTabs
          builds={builds}
          selected={selected}
          compared={Math.min(builds.length, 6)}
          weapons={args.weapons}
          onSelect={setSelected}
          onAdd={(weaponId) => {
            add({ id: '', name: library.weapons.get(weaponId)?.name ?? weaponId });
          }}
          onDuplicate={(id) => {
            const build = builds.find((each) => each.id === id);
            if (build !== undefined) add(build);
          }}
          onChangeWeapon={(id, weaponId) => {
            const name = library.weapons.get(weaponId)?.name ?? weaponId;
            setBuilds(builds.map((build) => (build.id === id ? { ...build, name } : build)));
          }}
          onRename={(id, label) => {
            setBuilds(builds.map((build) => (build.id === id ? { ...build, label } : build)));
          }}
          onRemove={(id) => {
            setBuilds(builds.filter((build) => build.id !== id));
            setSelected(builds.find((build) => build.id !== id)?.id ?? '');
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof BuildTabs>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One build: it can't be removed, and there is nothing to compare. */
export const OneBuild: Story = {};

/** Three builds and Compare, open on the comparison: the second is labelled. */
export const Comparing: Story = {
  args: {
    builds: [
      { id: 'a', name: 'Felarx' },
      { id: 'b', name: 'Felarx', label: 'Heat' },
      { id: 'c', name: 'Laetum' },
    ],
    selected: 'compare',
    compared: 3,
  },
  // A build's label is the player's own words, left as typed: no damage marks (ABA-292).
  parameters: { damageMarks: false },
};
