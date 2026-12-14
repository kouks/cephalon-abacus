import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent } from 'storybook/test';

import { Menu } from './Menu';

const meta = {
  title: 'Overlays/Menu',
  component: Menu,
  args: {
    trigger: { children: 'Add a graph', icon: 'plus' },
    onAction: fn(),
    items: [
      { id: 'damage', label: 'Damage', section: 'Graph' },
      { id: 'health', label: 'Enemy health', section: 'Graph' },
      { id: 'buffs', label: 'Buff uptime', section: 'Track' },
      { id: 'statuses', label: 'Statuses on the enemy', section: 'Track', badge: '6' },
      { id: 'events', label: 'Events', section: 'Track' },
    ],
  },
} satisfies Meta<typeof Menu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = {
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
  },
};

/** A build tab's actions, behind an icon. */
export const IconTrigger: Story = {
  args: {
    trigger: { icon: 'chevronDown', label: 'Build actions', variant: 'ghost' },
    items: [
      { id: 'rename', label: 'Rename' },
      { id: 'duplicate', label: 'Duplicate' },
      { id: 'share', label: 'Copy share link' },
      { id: 'close', label: 'Close tab' },
    ],
  },
};

/** A graph's actions, its series in a submenu of settings, each ticked while it is shown. */
export const Submenu: Story = {
  args: {
    trigger: { icon: 'more', label: 'Actions for Damage', variant: 'ghost' },
    items: [
      { id: 'rename', label: 'Rename graph' },
      {
        id: 'series',
        label: 'Series',
        items: [
          { id: 'crits', label: 'Direct by crit tier', isChecked: true },
          { id: 'types', label: 'Direct by damage type', isChecked: false },
          { id: 'health', label: 'Health', isChecked: true },
        ],
      },
      { id: 'down', label: 'Move down' },
      { id: 'remove', label: 'Remove graph' },
    ],
  },
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}{ArrowDown}{ArrowRight}');
  },
};

/** Settings, some that can't be turned on, and the line at the foot that says why. */
export const Disabled: Story = {
  args: {
    trigger: { children: 'Builds' },
    items: [
      { id: 'a', label: 'A · Felarx · Viral crit', isChecked: true },
      { id: 'b', label: 'B · Felarx · Viral heat', isChecked: true },
      { id: 'c', label: 'C · Torid', isChecked: false, isDisabled: true },
    ],
    foot: 'Six builds at most',
  },
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
  },
};
