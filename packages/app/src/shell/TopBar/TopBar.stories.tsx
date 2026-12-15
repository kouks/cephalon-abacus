import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { BuildTabs } from '../BuildTabs/BuildTabs';
import { TopBar } from './TopBar';

const meta = {
  title: 'Shell/TopBar',
  component: TopBar,
  args: {
    gameVersion: '44.1.4.1',
    onShare: fn(),
    children: (
      <BuildTabs
        builds={[
          { id: 'a', name: 'Felarx' },
          { id: 'b', name: 'Laetum' },
        ]}
        selected="a"
        compared={2}
        weapons={[]}
        onSelect={fn()}
        onAdd={fn()}
        onDuplicate={fn()}
        onChangeWeapon={fn()}
        onRename={fn()}
        onRemove={fn()}
      />
    ),
  },
} satisfies Meta<typeof TopBar>;

export default meta;

/** The name, two builds, the game version, Share and Save. */
export const WithBuilds: StoryObj<typeof meta> = {};
