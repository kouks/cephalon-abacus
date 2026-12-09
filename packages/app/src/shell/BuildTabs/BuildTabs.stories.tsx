import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import type { BuildTab } from '../buildTabs';
import { BuildTabs } from './BuildTabs';

const meta = {
  title: 'Shell/BuildTabs',
  component: BuildTabs,
  args: {
    builds: [{ id: 'a', name: 'Felarx' }],
    selected: 'a',
    onSelect: fn(),
    onAdd: fn(),
    onCopy: fn(),
    onRename: fn(),
    onRemove: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [builds, setBuilds] = useState<readonly BuildTab[]>(args.builds);
      const [selected, setSelected] = useState(args.selected);
      const add = (name: string) => {
        const id = String(Date.now());
        setBuilds([...builds, { id, name }]);
        setSelected(id);
      };
      return (
        <BuildTabs
          builds={builds}
          selected={selected}
          onSelect={setSelected}
          onAdd={() => {
            add('New build');
          }}
          onCopy={(id) => {
            add(`${builds.find((build) => build.id === id)?.name ?? ''} (copy)`);
          }}
          onRename={(id, name) => {
            setBuilds(builds.map((build) => (build.id === id ? { id, name } : build)));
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

/** Three builds and Compare, open on the comparison. */
export const Comparing: Story = {
  args: {
    builds: [
      { id: 'a', name: 'Felarx' },
      { id: 'b', name: 'Felarx, Heat' },
      { id: 'c', name: 'Laetum' },
    ],
    selected: 'compare',
  },
};
