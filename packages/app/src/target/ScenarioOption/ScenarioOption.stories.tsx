import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioGroup } from 'react-aria-components';

import { TARGET_KINDS } from '../target';
import { kinds } from '../TargetColumns/TargetColumns.css';
import { ScenarioOption } from './ScenarioOption';

const [clem, enemy, group, custom] = TARGET_KINDS;

const meta = {
  title: 'Target/ScenarioOption',
  component: ScenarioOption,
  args: clem,
  // In its group's border, as TargetColumns puts it.
  render: (args) => (
    <RadioGroup aria-label="Target" defaultValue="clem" className={kinds} style={{ width: 240 }}>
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

/** All four as one control, as the target dialog has them: Clem chosen. */
export const Group: Story = {
  render: () => (
    <RadioGroup aria-label="Target" defaultValue="clem" className={kinds} style={{ width: 240 }}>
      {TARGET_KINDS.map((kind) => (
        <ScenarioOption key={kind.id} {...kind} />
      ))}
    </RadioGroup>
  ),
};
