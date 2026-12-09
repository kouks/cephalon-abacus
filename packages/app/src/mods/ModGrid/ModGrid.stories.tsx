import type { Polarity } from '@abacus/data/schema/module';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { moduleOf, weaponOf } from '@/testing/library';

import { MOD_TYPE } from '../drag';
import type { Equipped, SlotId, SlotState } from '../slots';
import { ModGrid } from './ModGrid';

const at = (id: string, rank?: number): Equipped => {
  const mod = moduleOf(id);
  return { mod, rank: rank ?? mod.rank?.max ?? 0 };
};

const slotsOf = (ids: readonly string[], polarities: readonly (Polarity | undefined)[]) =>
  ids.map((id, index): SlotState => {
    const polarity = polarities[index];
    return { ...(polarity === undefined ? {} : { polarity }), equipped: at(id) };
  });

const SOMA = [
  'serration',
  'split-chamber',
  'point-strike',
  'vital-sense',
  'hammer-shot',
  'high-voltage',
  'infected-clip',
  'heavy-caliber',
];

const FORMAED: readonly Polarity[] = [
  'madurai',
  'madurai',
  'madurai',
  'madurai',
  'vazarin',
  'madurai',
  'naramon',
  'madurai',
];

const meta = {
  title: 'Mods/ModGrid',
  component: ModGrid,
  args: {
    weapon: weaponOf('soma-prime'),
    slots: slotsOf(SOMA, FORMAED),
    exilus: {
      polarity: 'naramon',
      equipped: { ...at('vigilante-supplies'), set: { equipped: 1, pieces: 6 } },
    },
    arcane: { equipped: at('primary-merciless') },
    forma: 6,
    onPress: fn(),
    onDrop: fn(),
    onRemove: fn(),
  },
} satisfies Meta<typeof ModGrid>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime with six Forma: 47 of 60. */
export const Build: Story = {};

/** The same mods on its own two Madurai slots: over capacity, and said so. */
export const OverCapacity: Story = {
  args: { slots: slotsOf(SOMA, ['madurai', 'madurai']), forma: 0 },
};

export const Clash: Story = {
  args: {
    slots: slotsOf(['serration', 'amalgam-serration', 'point-strike', 'critical-delay'], []),
  },
};

const EMPTY: readonly SlotState[] = [
  { polarity: 'madurai' },
  { polarity: 'madurai' },
  {},
  {},
  {},
  {},
  {},
  {},
];

/** Drag a mod in, or remove one: the capacity follows. */
export const Interactive: Story = {
  args: { slots: EMPTY, exilus: { polarity: 'naramon' }, arcane: {}, forma: 0 },
  render: (args) => {
    const Stateful = () => {
      const [slots, setSlots] = useState(args.slots);
      const place = (slot: SlotId, state: SlotState) => {
        if (typeof slot === 'number')
          setSlots(slots.map((old, index) => (index === slot ? state : old)));
      };
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <span style={{ display: 'flex', gap: 8 }}>
            {['serration', 'split-chamber', 'point-strike'].map((id) => (
              <span
                key={id}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData(MOD_TYPE, id);
                }}
                style={{ padding: 8, border: '1px dashed currentColor', cursor: 'grab' }}
              >
                {moduleOf(id).name}
              </span>
            ))}
          </span>
          <ModGrid
            {...args}
            slots={slots}
            onDrop={(slot, id) => {
              place(slot, { ...(typeof slot === 'number' ? slots[slot] : {}), equipped: at(id) });
            }}
            onRemove={(slot) => {
              const polarity = typeof slot === 'number' ? slots[slot]?.polarity : undefined;
              place(slot, polarity === undefined ? {} : { polarity });
            }}
          />
        </div>
      );
    };
    return <Stateful />;
  },
};
