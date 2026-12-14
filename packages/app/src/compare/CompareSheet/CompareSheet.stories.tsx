import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, within } from 'storybook/test';

import { comparedTabs, sixCompared } from '@/testing/comparison';

import { CompareSheet } from './CompareSheet';

const three = sixCompared.slice(0, 3);

const menuOf = (builds: typeof sixCompared) => ({
  builds: comparedTabs,
  compared: builds.map(({ id }) => id),
  onToggle: fn(),
});

const meta = {
  title: 'Compare/CompareSheet',
  component: CompareSheet,
  args: {
    builds: three,
    menu: menuOf(three),
    baseline: '1',
    onBaseline: fn(),
    onOpen: fn(),
  },
} satisfies Meta<typeof CompareSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Felarx at a level 90 Heavy Gunner, bare of all but its Galvanized mods, then with Primed Ravage, then with Incendiary Coat. */
export const ThreeBuilds: Story = {};

/** Six, the most: one that never kills, another weapon, and one the engine failed on. */
export const SixBuilds: Story = { args: { builds: sixCompared, menu: menuOf(sixCompared) } };

/** The same three against the second. */
export const AgainstB: Story = { args: { baseline: '2' } };

/** Every row, what is the same on every build too. */
export const EveryRow: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('switch', { name: 'Only what differs' }));
  },
};
