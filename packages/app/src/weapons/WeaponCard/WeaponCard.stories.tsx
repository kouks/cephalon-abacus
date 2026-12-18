import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent, within } from 'storybook/test';

import { evaluateNow } from '@/engine/evaluateNow';
import { library, weaponOf } from '@/testing/library';
import { theme } from '@/theme/Theme.css';
import { band } from '@/ui/Band.css';

import { WeaponCard, type WeaponCardProps } from './WeaponCard';

/** The engine's numbers for a weapon with mods at their max rank, on the neutral dummy. */
const cardOf = (weaponId: string, moduleIds: readonly string[] = []): WeaponCardProps => {
  const { byAttack } = evaluateNow(
    {
      build: {
        weaponId,
        modules: moduleIds.map((moduleId) => ({
          moduleId,
          rank: library.modules.get(moduleId)?.rank?.max ?? 0,
        })),
        conditionals: { all: 'on', overrides: [] },
        elementOrder: [],
      },
      enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
      aim: { head: 0, body: 1, missBy: 0 },
      distance: 10,
      duration: 20,
      mode: 'expected',
    },
    library,
  );
  return {
    weapon: weaponOf(weaponId),
    attacks: byAttack,
    attackId: byAttack[0]?.attackId ?? '',
    onAttackChange: fn(),
  };
};

const meta = {
  title: 'Weapons/WeaponCard',
  component: WeaponCard,
  // The weapon's column of its band, on the raised ground.
  decorators: [
    (Story) => (
      <div
        className={band}
        style={{
          width: '20rem',
          padding: '16px 20px 20px',
          background: theme.color.surface.raised,
        }}
      >
        <Story />
      </div>
    ),
  ],
  args: cardOf('soma-prime', [
    'serration',
    'split-chamber',
    'point-strike',
    'vital-sense',
    'hammer-shot',
    'speed-trigger',
  ]),
  render: (args) => {
    const Stateful = () => {
      const [attackId, setAttackId] = useState(args.attackId);
      return <WeaponCard {...args} attackId={attackId} onAttackChange={setAttackId} />;
    };
    return <Stateful />;
  },
} satisfies Meta<typeof WeaponCard>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime with six mods: each stat they change reads base → modded. */
export const Modded: Story = {};

export const Unmodded: Story = { args: cardOf('soma-prime') };

/** Felarx's Incarnon form is a firing mode of its own: both modes' stats, the chosen one first. */
export const FiringModes: Story = { args: cardOf('felarx', ['serration', 'point-strike']) };

/** Tiberon Prime's three firing modes, more than the card's height: they scroll inside it (ABA-399). */
export const ManyFiringModes: Story = { args: cardOf('tiberon-prime', ['serration']) };

/** A melee weapon has no magazine, reload or multishot, its fire rate is its attack speed, and each move is an attack. */
export const Melee: Story = { args: cardOf('gram-prime', ['pressure-point', 'organ-shatter']) };

/** Toxin and cold combine: Felarx deals Impact, Puncture and Slash, and Viral. */
export const Elements: Story = {
  args: cardOf('felarx', ['contagious-spread', 'chilling-grasp']),
};

/** Where Damage comes from, open beside its row: its modded base, then each element (ABA-583). */
export const Sums: Story = {
  args: cardOf('felarx', ['serration', 'contagious-spread', 'chilling-grasp', 'point-strike']),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /^Damage: / }));
  },
};
