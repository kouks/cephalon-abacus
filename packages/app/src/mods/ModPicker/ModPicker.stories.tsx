import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { ModGrid } from '../ModGrid/ModGrid';
import type { SlotId, SlotState } from '../slots';
import { ModPicker } from './ModPicker';

const modules = [...library.modules.values()];

const meta = {
  title: 'Mods/ModPicker',
  component: ModPicker,
  args: {
    weapon: weaponOf('soma-prime'),
    kind: 'mod',
    modules,
    equipped: [moduleOf('serration'), moduleOf('point-strike')],
    onPick: fn(),
  },
} satisfies Meta<typeof ModPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime's mods: Serration and Point Strike are on, so they and what they exclude say so. */
export const Mods: Story = {};

export const Exilus: Story = { args: { kind: 'exilus' } };

export const Arcanes: Story = { args: { kind: 'arcane' } };

export const NothingFits: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('searchbox'), 'no such mod');
  },
};

export const FocusVisible: Story = {
  play: async ({ canvas }) => {
    await canvas.findAllByRole('row');
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
  },
};

type Build = Readonly<Record<string, SlotState>>;

const equip = (
  build: Build,
  slot: SlotId,
  picked: { id: string; rank: number | undefined },
): Build => {
  const { id, rank } = picked;
  const mod = moduleOf(id);
  const equipped = { mod, rank: rank ?? mod.rank?.max ?? 0 };
  return { ...build, [slot]: { ...build[slot], equipped } };
};

const unequip = (build: Build, slot: SlotId): Build => {
  const polarity = build[slot]?.polarity;
  return { ...build, [slot]: polarity === undefined ? {} : { polarity } };
};

/**
 * Press a slot, then pick a mod for it by click or Enter; or drag a mod by its grip to a slot, by
 * pointer, or by keyboard: Enter on the grip, Tab to the slot, Enter.
 */
export const WithGrid: Story = {
  render: (args) => {
    const Stateful = () => {
      const [build, setBuild] = useState<Build>({ 0: { polarity: 'madurai' } });
      const [target, setTarget] = useState<SlotId>(0);
      const put = (slot: SlotId, id: string, rank: number | undefined) => {
        setBuild(equip(build, slot, { id, rank }));
      };
      const kind = target === 'exilus' || target === 'arcane' ? target : 'mod';
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <ModGrid
            weapon={args.weapon}
            slots={Array.from({ length: 8 }, (_, at) => build[at] ?? {})}
            exilus={build['exilus'] ?? {}}
            arcane={build['arcane'] ?? {}}
            forma={1}
            onPress={setTarget}
            onDrop={put}
            onRemove={(slot) => {
              setBuild(unequip(build, slot));
            }}
          />
          <ModPicker
            key={kind}
            {...args}
            kind={kind}
            equipped={Object.values(build).flatMap(({ equipped }) => equipped?.mod ?? [])}
            onPick={(id, rank) => {
              put(target, id, rank);
            }}
          />
        </div>
      );
    };
    return <Stateful />;
  },
};
