import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { moduleOf } from '@/testing/library';

import { MOD_TYPE } from '../drag';
import type { Equipped } from '../slots';
import { ModSlot } from './ModSlot';

const serration: Equipped = { mod: moduleOf('serration'), rank: 10 };

const meta = {
  title: 'Mods/ModSlot',
  component: ModSlot,
  // A slot fills its column of the grid; alone, it gets one a slot wide.
  decorators: [
    (Story) => (
      <div style={{ width: 152 }}>
        <Story />
      </div>
    ),
  ],
  args: { id: 0, kind: 'mod', label: 'Slot 1', onPress: fn(), onDrop: fn(), onRemove: fn() },
} satisfies Meta<typeof ModSlot>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const EmptyPolarized: Story = { args: { polarity: 'naramon' } };

/** In a Madurai slot, Serration drains 7 of its 14. */
export const Matched: Story = { args: { polarity: 'madurai', equipped: serration } };

export const OtherPolarity: Story = { args: { polarity: 'vazarin', equipped: serration } };

export const WithProblem: Story = {
  args: {
    equipped: { mod: moduleOf('amalgam-serration'), rank: 10 },
    problem: "Can't go with Serration",
  },
};

export const Exilus: Story = {
  args: {
    kind: 'exilus',
    label: 'Exilus',
    polarity: 'naramon',
    equipped: { mod: moduleOf('vigilante-supplies'), rank: 5, set: { equipped: 1, pieces: 6 } },
  },
};

export const EmptyArcane: Story = { args: { kind: 'arcane', label: 'Arcane' } };

export const Arcane: Story = {
  args: {
    kind: 'arcane',
    label: 'Arcane',
    equipped: { mod: moduleOf('primary-merciless'), rank: 5 },
  },
};

export const FocusVisible: Story = {
  args: { equipped: serration },
  play: async () => {
    await userEvent.tab();
  },
};

const Draggable = ({ id }: { readonly id: string }) => (
  <span
    draggable
    onDragStart={(event) => {
      event.dataTransfer.setData(MOD_TYPE, id);
    }}
    style={{ padding: 8, border: '1px dashed currentColor', cursor: 'grab' }}
  >
    Drag {moduleOf(id).name}
  </span>
);

/** Drag the mod onto the slot: it lights up, and takes it. */
export const DropTarget: Story = {
  render: (args) => {
    const Dropping = () => {
      const [equipped, setEquipped] = useState<Equipped>();
      return (
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          <Draggable id="point-strike" />
          <ModSlot
            {...args}
            {...(equipped === undefined ? {} : { equipped })}
            onDrop={({ id }) => {
              setEquipped({ mod: moduleOf(id), rank: 5 });
            }}
          />
        </div>
      );
    };
    return <Dropping />;
  },
};
