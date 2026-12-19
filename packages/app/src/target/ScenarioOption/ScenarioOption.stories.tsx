import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioGroup } from 'react-aria-components';

import { library } from '@/testing/library';

import { FormationPicture } from '../FormationPicture/FormationPicture';
import { TARGET_KINDS } from '../target';
import { kinds } from '../TargetColumns/TargetColumns.css';
import { ScenarioOption } from './ScenarioOption';

const [clem, enemy, group, custom] = TARGET_KINDS;

const meta = {
  title: 'Target/ScenarioOption',
  component: ScenarioOption,
  args: clem,
  // In its column, as TargetColumns puts it.
  render: (args) => (
    <RadioGroup aria-label="Target" defaultValue="clem" className={kinds} style={{ width: 248 }}>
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

/** A battle group. */
export const BattleGroup: Story = { args: group };

/** A custom enemy waits, and says so. */
export const Custom: Story = { args: custom };

/** With a picture before its name, as a formation has. */
export const WithPicture: Story = {
  args: { ...group, picture: <FormationPicture formation="packs" library={library} /> },
};

/** All four as the target dialog's first column has them: Clem chosen. */
export const Group: Story = {
  render: () => (
    <RadioGroup aria-label="Target" defaultValue="clem" className={kinds} style={{ width: 248 }}>
      {TARGET_KINDS.map((kind) => (
        <ScenarioOption key={kind.id} {...kind} />
      ))}
    </RadioGroup>
  ),
};
