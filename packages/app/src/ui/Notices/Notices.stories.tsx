import type { Meta, StoryObj } from '@storybook/react-vite';

import { Notices } from './Notices';

const NAMES: Readonly<Record<string, string>> = {
  serration: 'Serration',
  'amalgam-serration': 'Amalgam Serration',
  normal: 'Auto',
  'soma-prime': 'Soma Prime',
};

const meta = {
  title: 'Feedback/Notices',
  component: Notices,
  args: {
    nameOf: (id: string) => NAMES[id] ?? id,
    warnings: [
      { code: 'exclusiveGroup', moduleId: 'amalgam-serration', keptId: 'serration' },
      { code: 'rankAboveMax', moduleId: 'serration', rank: 12, max: 10 },
      { code: 'outOfRange', attackId: 'normal', range: 20, distance: 24.5 },
      { code: 'leftOut', attackId: 'normal', what: 'spoolUp' },
    ],
  },
} satisfies Meta<typeof Notices>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Both: Story = {};

export const LeftOutOnly: Story = {
  args: { warnings: [{ code: 'leftOut', attackId: 'normal', what: 'beamRamp' }] },
};

export const None: Story = { args: { warnings: [] } };
