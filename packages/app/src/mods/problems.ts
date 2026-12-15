import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { isWarframeArcane } from '@/buffs/buffs';

import { fits } from './fits';

/** The kind of slot a module is in. */
export type SlotKind = 'mod' | 'exilus' | 'arcane';

export type Placed = { readonly kind: SlotKind; readonly mod?: Module | undefined };

/** What goes in a kind of slot: any mod, an exilus mod, a weapon's arcane. */
const KIND_PROBLEMS: Readonly<Record<SlotKind, (mod: Module) => string | undefined>> = {
  mod: (mod) => (mod.kind === 'arcane' ? 'An arcane goes in the arcane slot' : undefined),
  exilus: (mod) => (mod.exilus === true ? undefined : 'Only an exilus mod goes here'),
  arcane: (mod) => {
    if (mod.kind !== 'arcane') return 'Only an arcane goes here';
    return isWarframeArcane(mod) ? 'A Warframe arcane goes in the Warframe section' : undefined;
  },
};

/** Two of one exclusive group, or two rivens: the game takes one riven on a weapon. */
const excludes = (mod: Module, other: Module) =>
  (mod.exclusiveGroup !== undefined && other.exclusiveGroup === mod.exclusiveGroup) ||
  (mod.kind === 'riven' && other.kind === 'riven');

/** Why a module can't go beside the others: it is one of them, or one of them excludes it. */
export const clashOf = (mod: Module, others: readonly Module[]) => {
  const twice = others.find((other) => other.id === mod.id);
  if (twice !== undefined) return `${mod.name} is in another slot`;
  const excluded = others.find((other) => excludes(mod, other));
  return excluded === undefined ? undefined : `Can't go with ${excluded.name}`;
};

/**
 * Why each placed module is wrong where it is, or nothing: it doesn't fit the weapon or its kind of
 * slot, or another one equipped is the same or excludes it.
 */
export const problemsOf = (weapon: Weapon, placed: readonly Placed[]) =>
  placed.map(({ kind, mod }, index) => {
    if (mod === undefined) return undefined;
    if (!fits(mod, weapon)) return `Doesn't fit ${weapon.name}`;
    const others = placed.flatMap((other, at) =>
      at === index || other.mod === undefined ? [] : [other.mod],
    );
    return KIND_PROBLEMS[kind](mod) ?? clashOf(mod, others);
  });
