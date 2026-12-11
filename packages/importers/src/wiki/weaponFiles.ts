import type { Weapon } from '@abacus/data/schema/weapon';

import type { CatalogRow } from './conditionOverload/catalog';
import type { Correction } from './corrections';
import type { EvolutionPage } from './evolutions/evolutions';
import { importGuns } from './importGuns';
import { meleeOf } from './melee';
import type { WikiModule } from './modules';
import { WIKI_MODULES } from './modules';
import type { Override } from './overrides';
import type { Note } from './read';

/**
 * The library's weapons before it was written from the wiki (ABA-158). Each equals its import with
 * its overrides, so it stays in whatever the notes say.
 */
export const SEED_WEAPONS: readonly string[] = [
  'braton',
  'soma-prime',
  'tigris-prime',
  'hek',
  'felarx',
  'phenmor',
  'torid',
  'vectis',
  'vectis-prime',
  'paris',
  'burston',
  'amprex',
  'penta',
  'nagantaka-prime',
  'kohm',
  'kuva-kohm',
  'lex',
  'kuva-nukor',
  'laetum',
  'gram-prime',
  'nikana-prime',
  'orthos-prime',
  'heat-dagger',
  'innodem',
  'glaive-prime',
  'exalted-umbra-blade',
];

export type WeaponSources = {
  /** Each module's raw Lua. */
  readonly modules: Readonly<Record<WikiModule, string>>;
  /** The overrides of guns (`weapons.json`) and of melee weapons (`melee.json`). */
  readonly overrides: { readonly guns: readonly Override[]; readonly melee: readonly Override[] };
  /** Fixes to the wiki's own entries, before they are mapped (`wikiCorrections.json`). */
  readonly corrections: readonly Correction[];
  /** The Condition Overload (Mechanic) page's attack catalog (`catalogOf`). */
  readonly conditionOverload: readonly CatalogRow[];
  /** The pages that list Incarnon forms' evolutions (`evolutionPagesIn`). */
  readonly evolutions: readonly EvolutionPage[];
  readonly procs: ReadonlyMap<string, string>;
  readonly gameVersion: string;
};

/** A library file: the envelope every library file has (BIBLE §1). */
export type WeaponFile = {
  readonly schemaVersion: 1;
  readonly gameVersion: string;
  readonly source: string;
  readonly items: readonly Weapon[];
};

/**
 * A note that its form is left out, or, once it is, one on the form's attacks (ABA-252), or on a row
 * of the Condition Overload catalog that matched none of its attacks, which the weapon is whole
 * without (ABA-261).
 */
const isOnFormLeftOut = (weapon: Weapon, { field }: Note) =>
  field === 'Incarnon' ||
  field === 'conditionOverload' ||
  (weapon.incarnon === undefined && field.startsWith('Incarnon.'));

/**
 * Whether a weapon goes in the library: one the importer mapped in full, but for an Incarnon form
 * it left out, or a seed weapon. One with other notes waits for an override.
 */
const isWritten = (weapon: Weapon, notes: readonly Note[]) =>
  SEED_WEAPONS.includes(weapon.id) ||
  notes.every((note) => note.weapon !== weapon.name || isOnFormLeftOut(weapon, note));

const fileOf = (module: WikiModule, sources: WeaponSources): WeaponFile => {
  const { modules, overrides, corrections, conditionOverload, evolutions, procs, gameVersion } =
    sources;
  const melee = module === 'melee';
  const { weapons, notes } = importGuns({
    sources: [modules[module]],
    gameVersion,
    procs,
    overrides: melee ? overrides.melee : overrides.guns,
    corrections,
    conditionOverload,
    evolutions,
    ...(melee ? { mapOf: meleeOf } : {}),
  });
  return {
    schemaVersion: 1,
    gameVersion,
    source: `https://wiki.warframe.com/w/Module:Weapons/data/${module}`,
    items: weapons.filter((weapon) => isWritten(weapon, notes)),
  };
};

/** `library/weapons/<module>.json` for each of the wiki's modules, from its import and overrides. */
export const weaponFiles = (sources: WeaponSources): Readonly<Record<WikiModule, WeaponFile>> =>
  Object.fromEntries(WIKI_MODULES.map((module) => [module, fileOf(module, sources)])) as Record<
    WikiModule,
    WeaponFile
  >;
