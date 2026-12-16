import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent } from 'storybook/test';

import { Archive } from './Archive';

const meta = {
  title: 'Shell/Archive',
  component: Archive,
  args: {
    builds: [
      { id: '1', name: 'Felarx' },
      { id: '2', name: 'Laetum · Heat' },
    ],
    comparisons: [{ id: 'c3', name: 'Crit' }],
    onOpen: fn(),
    onRestore: fn(),
    onDelete: fn(),
    restoreFocus: ({ defaultTarget }) => defaultTarget,
  },
  // The names are players' labels, which damage types' marks never go in.
  parameters: { damageMarks: false },
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
  },
} satisfies Meta<typeof Archive>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {};

/** A name too long for a row wraps to two lines, then is cut. */
export const LongName: Story = {
  args: {
    builds: [
      {
        id: '1',
        name: 'Kuva Bramma · Heat and Viral for the Steel Path Circuit, with Primary Merciless',
      },
      { id: '2', name: 'Felarx · Supercalifragilisticexpialidociouslylongunbrokenlabel' },
    ],
  },
};

/** Only comparisons: no Builds heading. */
export const ComparisonsOnly: Story = {
  args: {
    builds: [],
    comparisons: [
      { id: 'c3', name: 'Crit' },
      { id: 'c4', name: 'Compare' },
    ],
  },
};

/** More than fit: the list scrolls inside the popover. */
export const Long: Story = {
  args: {
    builds: Array.from({ length: 16 }, (_, at) => ({
      id: String(at),
      name: `Braton · Build ${String(at + 1)}`,
    })),
  },
};
