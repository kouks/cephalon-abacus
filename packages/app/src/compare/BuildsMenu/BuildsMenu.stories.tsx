import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent } from 'storybook/test';

import { BuildsMenu } from './BuildsMenu';

const FIVE = [
  { id: '1', name: 'Felarx', label: 'Viral crit' },
  { id: '2', name: 'Felarx', label: 'Viral heat' },
  { id: '3', name: 'Felarx', label: 'Corrosive' },
  { id: '4', name: 'Torid', label: 'Incarnon' },
  { id: '5', name: 'Phenmor' },
];

const meta = {
  title: 'Compare/BuildsMenu',
  component: BuildsMenu,
  args: { builds: FIVE, compared: ['1', '2', '3'], onToggle: fn() },
} satisfies Meta<typeof BuildsMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

const open = async () => {
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
};

/** Three of five ticked: any can be ticked or unticked. */
export const ThreeOfFive: Story = { play: open };

/** Six of eight: the other two can't be ticked, and the menu's foot says why. */
export const SixOfEight: Story = {
  args: {
    builds: [
      { id: '1', name: 'Felarx', label: 'Viral crit' },
      { id: '2', name: 'Felarx', label: 'Viral heat' },
      { id: '3', name: 'Torid', label: 'Incarnon' },
      { id: '4', name: 'Torid' },
      { id: '5', name: 'Phenmor' },
      { id: '6', name: 'Cedo' },
      { id: '7', name: 'Felarx', label: 'Corrosive' },
      { id: '8', name: 'Kuva Zarr' },
    ],
    compared: ['1', '2', '3', '4', '5', '6'],
  },
  play: open,
};

/** Two ticked: neither can be unticked. */
export const TwoOfFive: Story = { args: { compared: ['1', '4'] }, play: open };

export const Closed: Story = {};
