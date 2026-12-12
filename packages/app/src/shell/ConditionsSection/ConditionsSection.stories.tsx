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

const felarx = withBuffs(buildOf('felarx', ['galvanized-savvy']), [{ moduleId: 'roar' }]);

const meta = {
  title: 'Shell/ConditionsSection',
  component: ConditionsSection,
  args: {
    library,
    build: felarx,
    scenario: { ...DEFAULT_BUILDS.shared, build: felarx.build },
    onChange: fn(),
    onScenarioChange: fn(),
  },
  render: (args) => {
    const Stateful = () => {
      const [build, setBuild] = useState(args.build);
      const [shared, setShared] = useState(DEFAULT_BUILDS.shared);
      const scenario = { ...shared, build: build.build };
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
            const { build: settings, ...rest } = next;
            setShared(rest);
            setBuild({ ...build, build: settings });
            args.onScenarioChange(next);
          }}
        />
      );
    };
    return <Stateful />;
  },
} satisfies Meta<typeof ConditionsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** An Incarnon shotgun with an on-kill mod and Roar: all four cards. */
export const Felarx: Story = {};

/** A melee weapon's combat settings, and its conditional. */
export const Melee: Story = {
  args: { build: buildOf('gram-prime', ['primed-pressure-point', 'blood-rush']) },
};

/** A bare gun without a form: nothing to list, and no Incarnon form in Combat. */
export const Bare: Story = { args: { build: buildOf('soma-prime', []) } };

/** Ten buffs: the list scrolls, and the band stays as tall as its other parts. */
export const ManyBuffs: Story = {
  args: {
    build: withBuffs(
      felarx,
      [
        'roar',
        'eclipse',
        'xatas-whisper',
        'toxic-lash',
        'vex-armor',
        'covenant',
        'electric-shield',
        'damage-blessing',
        'phoenix-talons',
        'excalibur-umbra-swords',
      ].map((moduleId) => ({ moduleId })),
    ),
  },
};

/** Folded by its button: Roar and two more, and nothing else off its default. */
export const Folded: Story = {
  args: {
    build: withBuffs(felarx, [
      ...(felarx.buffs ?? []),
      { moduleId: 'eclipse' },
      { moduleId: 'xatas-whisper' },
    ]),
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Hide conditions' }));
  },
};
