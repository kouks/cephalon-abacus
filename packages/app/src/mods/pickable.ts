import type { Library } from '@abacus/data/load/library';
import type { Module, Polarity } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { isWarframeArcane } from '@/buffs/buffs';

import { drainAt } from './drain';
import { fits } from './fits';
import { clashOf, type SlotKind } from './problems';

/** What a kind of slot can take, before the weapon has a say. */
const GOES_IN: Readonly<Record<SlotKind, (mod: Module) => boolean>> = {
  mod: (mod) => mod.kind === 'mod' || mod.kind === 'riven',
  exilus: (mod) => mod.kind === 'mod' && mod.exilus === true,
  arcane: (mod) => mod.kind === 'arcane' && !isWarframeArcane(mod),
};

export type Pickable = { readonly mod: Module; readonly clash?: string };

/** Each combined element and the two it is made of, by id: viral, cold and toxin. */
export type ElementParts = ReadonlyMap<string, readonly string[]>;

export type PickOrder = 'name' | 'drain';

/** Damage mods, those that aren't exilus mods, or exilus mods. */
export type ModFilter = 'damage' | 'exilus';

export type PickableOptions = {
  readonly weapon: Weapon;
  readonly kind: SlotKind;
  readonly modules: readonly Module[];
  /** What the build has on already: those are left out, and those they exclude say so. */
  readonly equipped: readonly Module[];
  readonly search: string;
  readonly parts?: ElementParts;
  /** Only mods of this polarity. Absent: any. */
  readonly polarity?: Polarity | undefined;
  /** Only damage mods or only exilus mods. Absent: both. */
  readonly filter?: ModFilter | undefined;
  readonly order?: PickOrder;
};

/** Combined elements by their parts, from the library's damage types. */
export const elementPartsOf = (damageTypes: Library['damageTypes']): ElementParts =>
  new Map(
    [...damageTypes].flatMap(([id, { combinesFrom }]) =>
      combinesFrom === undefined ? [] : [[id, combinesFrom]],
    ),
  );

/**
 * What a search looks for: its words, and the two elements of each combined one whose name starts
 * with them, so "vira", "corro" or "v" find what "viral" does.
 */
const termsOf = (search: string, parts: ElementParts | undefined) => {
  const words = search.trim().toLowerCase();
  if (words === '') return [words];
  const combined = [...(parts ?? [])].filter(([id]) => id.startsWith(words));
  return [words, ...combined.flatMap(([, each]) => each)];
};

/** A mod's name and what it does, as a search reads them. */
const textOf = (mod: Module) => [mod.name, ...(mod.description ?? [])].join(' ').toLowerCase();

const byName = (a: Module, b: Module) => a.name.localeCompare(b.name);

/** The most drain first, at max rank, then by name. */
const ORDERS: Readonly<Record<PickOrder, (a: Module, b: Module) => number>> = {
  name: byName,
  drain: (a, b) => drainAt(b, maxRankOf(b)) - drainAt(a, maxRankOf(a)) || byName(a, b),
};

/**
 * The modules that fit the weapon and the kind of slot and aren't in the build yet, found by name
 * or by what they do, of the polarity and filter asked for, in the order asked for, each with what of the
 * build excludes it.
 */
export const pickableOf = (options: PickableOptions) => {
  const { weapon, kind, modules, equipped, polarity, filter } = options;
  const terms = termsOf(options.search, options.parts);
  const on = new Set(equipped.map(({ id }) => id));
  return modules
    .filter((mod) => GOES_IN[kind](mod) && fits(mod, weapon) && !on.has(mod.id))
    .filter((mod) => polarity === undefined || mod.polarity === polarity)
    .filter((mod) => filter === undefined || (mod.exilus === true) === (filter === 'exilus'))
    .filter((mod) => terms.some((term) => textOf(mod).includes(term)))
    .sort(ORDERS[options.order ?? 'name'])
    .map((mod): Pickable => {
      const clash = clashOf(mod, equipped);
      return clash === undefined ? { mod } : { mod, clash };
    });
};

/** A mod comes in at its max rank; its card in the slot lowers it. */
export const maxRankOf = (mod: Module) => mod.rank?.max ?? 0;
