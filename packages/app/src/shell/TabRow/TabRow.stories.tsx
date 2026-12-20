import type { Meta, StoryObj } from '@storybook/react-vite';
import { createRef } from 'react';
import { fn } from 'storybook/test';

import type { NavTabProps } from '../NavTab/NavTab';
import { TabRow } from './TabRow';

const tabOf = (id: string, label: string, kind: NavTabProps['kind'] = 'build'): NavTabProps => ({
  id,
  kind,
  label,
  tab: { isCurrent: id === 'c', onPress: fn() },
  actions: {
    trigger: { icon: 'chevronDown', label: `Actions for ${label}`, variant: 'ghost' },
    items: [{ id: 'rename', label: 'Rename' }],
    onAction: fn(),
  },
  handleContextMenu: fn(),
  onMove: fn(),
});

const meta = {
  title: 'Shell/TabRow',
  component: TabRow,
  args: {
    navRef: createRef<HTMLElement>(),
    builds: [tabOf('a', 'A · Felarx'), tabOf('b', 'B · Laetum'), tabOf('c', 'C · Gram Prime')],
    comparisons: [tabOf('d', 'A · Compare · Felarx vs Laetum vs Gram Prime', 'comparison')],
    onAdd: fn(),
    onCompare: fn(),
  },
} satisfies Meta<typeof TabRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The comparison's long label is cut, and whole in its tooltip. */
export const AllFit: Story = {};

/** In a narrow row: the one on screen, then those there is room for. */
export const SomeFit: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 560 }}>
        <Story />
      </div>
    ),
  ],
};
