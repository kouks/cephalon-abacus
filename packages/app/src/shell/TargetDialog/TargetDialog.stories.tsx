import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';

import { DEFAULT_BUILDS, shownBuild } from '../builds';
import { TargetDialog } from './TargetDialog';

const scenario = { ...DEFAULT_BUILDS.shared, build: shownBuild(DEFAULT_BUILDS).build };

const meta = {
  title: 'Shell/TargetDialog',
  component: TargetDialog,
  args: { library, scenario, isOpen: true, onOpenChange: fn(), onChange: fn() },
} satisfies Meta<typeof TargetDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The app's default target: Clem at level 9999, which counts as no faction until set to one. */
export const Clem: Story = {};

/** One enemy, a level 165 Heavy Gunner on the Steel Path, with Viral on it. */
export const OneEnemy: Story = {
  args: {
    scenario: {
      ...scenario,
      enemy: {
        id: 'heavy-gunner',
        level: 165,
        steelPath: true,
        modifiers: [],
        statuses: { virus: 4 },
      },
      aim: { head: 0.6, body: 0.4, missBy: 0 },
    },
  },
};

const level = { level: 165, steelPath: false };

/** A battle group of 18 in a hallway. */
export const BattleGroup: Story = {
  args: { scenario: { ...scenario, enemy: { ...scenario.enemy, ...level }, group: GROUP } },
};

/** A battle group that doesn't add up: what to fix in the footer, and nothing to use yet. */
export const GroupToFix: Story = {
  args: {
    scenario: {
      ...scenario,
      enemy: { ...scenario.enemy, ...level },
      group: { ...GROUP, roster: [{ id: 'lancer', share: 0.7 }] },
    },
  },
};

/** The neutral dummy, which the dialog doesn't offer: nothing is picked, and nothing can be used. */
export const NothingPicked: Story = {
  args: { scenario: { ...scenario, enemy: { ...scenario.enemy, id: 'neutral-dummy', level: 1 } } },
};
