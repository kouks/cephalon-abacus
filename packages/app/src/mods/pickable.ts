import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { fits } from './fits';
import { clashOf, type SlotKind } from './problems';

/** What a kind of slot can take, before the weapon has a say. */
const GOES_IN: Readonly<Record<SlotKind, (mod: Module) => boolean>> = {
  mod: (mod) => mod.kind === 'mod' || mod.kind === 'riven',
  exilus: (mod) => mod.kind === 'mod' && mod.exilus === true,
  arcane: (mod) => mod.kind === 'arcane',
};

export type Pickable = { readonly mod: Module; readonly clash?: string };

export type PickableOptions = {
  readonly weapon: Weapon;
  readonly kind: SlotKind;
  readonly modules: readonly Module[];
  /** What the build has on already: those are left out, and those they exclude say so. */
  readonly equipped: readonly Module[];
  readonly search: string;
};

/**
 * The modules that fit the weapon and the kind of slot and aren't in the build yet, by name, each
 * with what of the build excludes it.
 */
export const pickableOf = ({ weapon, kind, modules, equipped, search }: PickableOptions) => {
  const words = search.trim().toLowerCase();
  const on = new Set(equipped.map(({ id }) => id));
  return modules
    .filter((mod) => GOES_IN[kind](mod) && fits(mod, weapon) && !on.has(mod.id))
    .filter((mod) => mod.name.toLowerCase().includes(words))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((mod): Pickable => {
      const clash = clashOf(mod, equipped);
      return clash === undefined ? { mod } : { mod, clash };
    });
};

/** A mod comes in at its max rank; its card in the slot lowers it. */
export const maxRankOf = (mod: Module) => mod.rank?.max ?? 0;
