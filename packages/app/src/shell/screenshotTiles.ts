import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { SlotId } from '@/mods/slots';

import type { ReadBuild } from './screenshotBuild';
import { MOD_SLOTS } from './screenshotSlots';

/** Each slot's label, in ModGrid's order: the eight mods, then the arcane over the exilus. */
const SLOTS: readonly (readonly [SlotId, string])[] = [
  ...Array.from({ length: MOD_SLOTS }, (_, at) => [at, `Slot ${String(at + 1)}`] as const),
  ['arcane', 'Arcane'],
  ['exilus', 'Exilus'],
];

/** A slot as read, for the player to check: its mod, or none (ABA-371). */
export type ReviewTile = {
  /** "Slot 1", as ModGrid names it. */
  readonly label: string;
  readonly item?: Module;
  /** It holds a riven the player hasn't saved, so it is left empty (ABA-354). */
  readonly isRiven?: boolean;
  /** Read letter for letter; else the closest name, which the review marks. */
  readonly isExact: boolean;
};

/** What was read, slot by slot, in ModGrid's order. */
export const tilesOf = (read: ReadBuild): readonly ReviewTile[] =>
  SLOTS.map(([slot, label]) => {
    const found = read.slots.find((each) => each.slot === slot);
    return found === undefined
      ? { label, isExact: true, isRiven: slot === read.riven }
      : { label, item: found.item, isExact: found.isExact };
  });

/** What the review says of the stance, on a melee weapon alone: its slot isn't among the tiles. */
export const stanceTextOf = ({ stance, weapon }: ReadBuild, current: Weapon) => {
  if ((weapon?.item ?? current).melee === undefined) return undefined;
  if (stance === undefined) return 'Stance: none read';
  return `Stance: ${stance.item.name}${stance.isExact ? '' : ', the closest name: check it'}`;
};
