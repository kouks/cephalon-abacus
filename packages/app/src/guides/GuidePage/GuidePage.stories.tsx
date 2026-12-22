import type { Meta, StoryObj } from '@storybook/react-vite';

import { must } from '@abacus/data/assert';

import { GUIDES } from '../guides';
import { GuidePage } from './GuidePage';

const meta = {
  title: 'Guides/GuidePage',
  component: GuidePage,
  args: { guide: must(GUIDES[0], 'No guide') },
  // Prose, as the boards set it: it names damage types and statuses without their marks.
  parameters: { layout: 'fullscreen', damageMarks: false },
} satisfies Meta<typeof GuidePage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** How damage is calculated, its build Corecracker, against one enemy. */
export const DamageCalculation: Story = {};

/** DPS and time to kill, its build Praedos, against a battle group. */
export const DpsAndTimeToKill: Story = { args: { guide: must(GUIDES[4], 'No DPS guide') } };
