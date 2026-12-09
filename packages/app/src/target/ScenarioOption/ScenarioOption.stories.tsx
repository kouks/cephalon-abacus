import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioGroup } from 'react-aria-components';

import { TARGET_KINDS } from '../target';
import { ScenarioOption } from './ScenarioOption';

const [clem, enemy, group, custom] = TARGET_KINDS;

const meta = {
  title: 'Target/ScenarioOption',
  component: ScenarioOption,
  args: clem,
  render: (args) => (
    <RadioGroup aria-label="Target" defaultValue="clem">
      <ScenarioOption {...args} />
    </RadioGroup>
  ),
} satisfies Meta<typeof ScenarioOption>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Clem, chosen. */
export const Clem: Story = {};

/** One enemy. */
export const OneEnemy: Story = { args: enemy };

/** Battle groups wait, and say so. */
export const BattleGroup: Story = { args: group };

/** A custom enemy. */
export const Custom: Story = { args: custom };
