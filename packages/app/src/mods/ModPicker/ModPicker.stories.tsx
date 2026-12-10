import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn, userEvent } from 'storybook/test';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { ModGrid } from '../ModGrid/ModGrid';
import { elementPartsOf, type ModFilter } from '../pickable';
import type { Equipped, SlotId, SlotState } from '../slots';
import { ModPicker, type ModPickerProps } from './ModPicker';

const modules = [...library.modules.values()];

/** Folds and opens by its button, and keeps its filter, as its section lets it. */
const Folding = (args: ModPickerProps) => {
  const [isOpen, setOpen] = useState(args.isOpen);
  const [filter, setFilter] = useState(args.filter);
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    args.onOpenChange(next);
  };
  const handleFilterChange = (next: ModFilter | undefined) => {
    setFilter(next);
    args.onFilterChange(next);
  };
  return (
    <ModPicker
      {...args}
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      filter={filter}
      onFilterChange={handleFilterChange}
    />
  );
};

const meta = {
  title: 'Mods/ModPicker',
  component: ModPicker,
  args: {
    weapon: weaponOf('soma-prime'),
    modules,
    parts: elementPartsOf(library.damageTypes),
    equipped: [moduleOf('serration'), moduleOf('point-strike')],
    onPick: fn(),
    onEquip: fn(),
    isOpen: true,
    onOpenChange: fn(),
    filter: 'damage',
    onFilterChange: fn(),
  },
  render: (args) => <Folding {...args} />,
} satisfies Meta<typeof ModPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Soma Prime's damage mods: Serration and Point Strike are on, so they are left out, and what they exclude has a badge. */
export const Mods: Story = {};

/** Its exilus mods, as pressing the exilus slot shows them. */
export const Exilus: Story = { args: { filter: 'exilus' } };

/** Both kinds, once the filter is cleared by pressing the chosen one again. */
export const Both: Story = { args: { filter: undefined } };

/** Folded away: a button opens it again, as pressing a slot does. */
export const Folded: Story = { args: { isOpen: false } };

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

/** A slot with its polarity, and the mod given, if any. */
const holding = (build: Build, slot: SlotId, equipped?: Equipped): SlotState => {
  const polarity = build[slot]?.polarity;
  return { ...(polarity === undefined ? {} : { polarity }), ...(equipped && { equipped }) };
};

const equip = (
  build: Build,
  slot: SlotId,
  picked: { id: string; rank?: number | undefined },
): Build => {
  const mod = moduleOf(picked.id);
  const equipped = { mod, rank: picked.rank ?? mod.rank?.max ?? 0 };
  return { ...build, [slot]: holding(build, slot, equipped) };
};

/** A mod moved to another slot, swapping with what is there. */
const swap = (build: Build, from: SlotId, to: SlotId): Build => ({
  ...build,
  [from]: holding(build, from, build[to]?.equipped),
  [to]: holding(build, to, build[from]?.equipped),
});

const slotsOf = (build: Build) => ({
  slots: Array.from({ length: 8 }, (_, at) => build[at] ?? {}),
  exilus: build['exilus'] ?? {},
  arcane: build['arcane'] ?? {},
});

const MOD_SLOTS: readonly SlotId[] = [0, 1, 2, 3, 4, 5, 6, 7];

const firstFree = (build: Build): SlotId | undefined =>
  MOD_SLOTS.find((slot) => build[slot]?.equipped === undefined);

/** Removing, moving and ranking a slot's mod, as the grid asks. */
const changesTo = (build: Build, setBuild: (build: Build) => void) => ({
  onRemove: (slot: SlotId) => {
    setBuild({ ...build, [slot]: holding(build, slot) });
  },
  onMove: (from: SlotId, to: SlotId) => {
    setBuild(swap(build, from, to));
  },
  onRank: (slot: SlotId, rank: number) => {
    const equipped = build[slot]?.equipped;
    if (equipped !== undefined) setBuild(equip(build, slot, { id: equipped.mod.id, rank }));
  },
});

type Pressing = {
  readonly setTarget: (slot: SlotId) => void;
  readonly setFilter: (filter: ModFilter) => void;
  readonly setOpen: (isOpen: boolean) => void;
};

/** A slot pressed opens the picker on its kind of mods; the arcane has a dialog of its own (ArcaneDialog). */
const pressing = (set: Pressing) => (slot: SlotId) => {
  if (slot !== 'arcane') set.setTarget(slot);
  set.setFilter(slot === 'exilus' ? 'exilus' : 'damage');
  set.setOpen(true);
};

/**
 * Press a slot, then pick a mod for it by click or Enter, or right-click a mod to put it in the
 * first free slot; or drag a mod by its grip to a slot, by pointer, or by keyboard: Enter on the
 * grip, Tab to the slot, Enter. Drag a mod between slots to move or swap it (Alt and an arrow by
 * keyboard); its − and + (or those keys) change its rank; right-click it, press Delete or drag it
 * off to remove it.
 */
export const WithGrid: Story = {
  render: (args) => {
    const Stateful = () => {
      const [build, setBuild] = useState<Build>({ 0: { polarity: 'madurai' } });
      const [target, setTarget] = useState<SlotId>(0);
      const [isOpen, setOpen] = useState(true);
      const [filter, setFilter] = useState<ModFilter | undefined>('damage');
      const put = (slot: SlotId | undefined, id: string, rank?: number) => {
        if (slot !== undefined) setBuild(equip(build, slot, { id, rank }));
      };
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <ModGrid
            weapon={args.weapon}
            {...slotsOf(build)}
            onPress={pressing({ setTarget, setFilter, setOpen })}
            onDrop={put}
            {...changesTo(build, setBuild)}
          />
          <ModPicker
            {...args}
            equipped={Object.values(build).flatMap(({ equipped }) => equipped?.mod ?? [])}
            onPick={(id, rank) => {
              put(target, id, rank);
            }}
            onEquip={(id, rank) => {
              put(firstFree(build), id, rank);
            }}
            isOpen={isOpen}
            onOpenChange={setOpen}
            filter={filter}
            onFilterChange={setFilter}
          />
        </div>
      );
    };
    return <Stateful />;
  },
};
