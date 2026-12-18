import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { must } from '@abacus/data/assert';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';

import { type Build, DEFAULT_BUILDS, withBuffs, withSlots } from '../builds';
import { ConditionsSection } from './ConditionsSection';

const bare = must(DEFAULT_BUILDS.builds[0], 'A default build');

/** A build of the weapon with these mods in its first slots. */
const buildOf = (weaponId: string, moduleIds: readonly string[]): Build =>
  withSlots(
    { ...bare, build: { ...bare.build, weaponId } },
    Object.fromEntries(moduleIds.map((moduleId, slot) => [slot, { moduleId }])),
  );

const felarx = buildOf('felarx', ['galvanized-hell', 'galvanized-savvy']);

const meta = {
  title: 'Shell/ConditionsSection',
  component: ConditionsSection,
  args: {
    library,
    build: felarx,
    buildName: 'A · Felarx',
    scenario: { ...DEFAULT_BUILDS.shared, build: felarx.build },
    gains: { byId: new Map() },
    onChange: fn(),
    onScenarioChange: fn(),
    onTargetChange: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [build, setBuild] = useState(args.build);
      const [shared, setShared] = useState(DEFAULT_BUILDS.shared);
      const scenario = { ...shared, build: build.build };
      const handleScenario = (next: typeof scenario) => {
        const { build: settings, ...rest } = next;
        setShared(rest);
        setBuild({ ...build, build: settings });
      };
      return (
        <ConditionsSection
          {...args}
          build={build}
          scenario={scenario}
          attacks={evaluateNow(scenario, library).byAttack}
          onChange={(next) => {
            setBuild(next);
            args.onChange(next);
          }}
          onScenarioChange={(next) => {
            handleScenario(next);
            args.onScenarioChange(next);
          }}
          onTargetChange={(next) => {
            handleScenario(next);
            args.onTargetChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof ConditionsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Opens the dialog at a tab, by the band's button for it. */
const openAt =
  (tab: string): NonNullable<Story['play']> =>
  async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: new RegExp(`^${tab}`) }));
  };

/** An Incarnon shotgun with two on-kill mods: the band, a line for each tab. */
export const Felarx: Story = {};

/** The first tab: the fight's settings beside where the shots go. */
export const CombatAndEffort: Story = { play: openAt('Combat and effort') };

/** The second: each conditional of the build, and the kills elsewhere that earn them again. */
export const Conditionals: Story = { play: openAt('Conditionals') };

/** The third, with Roar and Sonar ticked: every buff on the left, those in the fight on the right. */
export const BuffsAndDebuffs: Story = {
  args: { build: withBuffs(felarx, [{ moduleId: 'roar' }, { moduleId: 'sonar' }]) },
  play: openAt('Buffs and debuffs'),
};

/** A module that counts the target's Cold stacks, on a weapon without Cold: set them on the target. */
export const CountsAStatus: Story = {
  args: { build: buildOf('gram-prime', ['melee-careen']), buildName: 'A · Gram Prime' },
  play: openAt('Conditionals'),
};

/** Modules that read your Warframe's stats, with the energy set under the 90% Overcharge needs. */
const readsStats = buildOf('felarx', ['primary-overcharge', 'primary-bulwark']);

export const ReadsYourStats: Story = {
  args: {
    build: {
      ...readsStats,
      build: { ...readsStats.build, player: { armor: 1400, energy: 100, maxEnergy: 150 } },
    },
    buildName: 'A · Felarx',
  },
  play: openAt('Conditionals'),
};

/** A melee weapon's combat settings. */
export const Melee: Story = {
  args: {
    build: buildOf('gram-prime', ['primed-pressure-point', 'blood-rush']),
    buildName: 'B · Gram Prime',
  },
  play: openAt('Combat and effort'),
};

/** A bare gun: no conditionals, no buffs, and no Incarnon form. */
export const Bare: Story = {
  args: { build: buildOf('soma-prime', []), buildName: 'A · Soma Prime' },
};
