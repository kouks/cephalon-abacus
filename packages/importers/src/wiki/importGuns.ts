import { weaponSchema } from '@abacus/data/schema/weapon';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { CatalogRow } from './conditionOverload/catalog';
import { withGunCO } from './conditionOverload/attacks';
import type { Correction } from './corrections';
import { corrected } from './corrections';
import type { GunContext } from './gun';
import type { EvolutionPage } from './evolutions/evolutions';
import { withListedEvolutions } from './evolutions/evolutions';
import { gunOf } from './gun';
import { LEFT_OUT, faultsOn, markedLeftOut, withModesThatMap } from './firingModes';
import { withWrittenForm } from './incarnon';
import type { LuaTable } from './lua';
import { luaModule } from './lua';
import type { Mapped, Override } from './overrides';
import { applyOverride, formAttacksOf, staleAttacks } from './overrides';
import { ABILITY_COMBOS } from './abilityCombos';
import { THROUGH_BODIES } from './throughBodies';
import { WIDTHS } from './widths';
import type { Note, Notes } from './read';
import { notesFor, tablesIn } from './read';

/** Maps one of the wiki's entries to a weapon, for the schema to check: `gunOf` or `meleeOf`. */
export type MapEntry = (entry: LuaTable, context: GunContext) => Mapped;

export type GunImport = {
  /** Each data module's raw Lua. */
  readonly sources: readonly string[];
  readonly gameVersion: string;
  /** The status each damage type procs, by the type's id (damageTypes.json). */
  readonly procs: ReadonlyMap<string, string>;
  readonly overrides: readonly Override[];
  /** Fixes to the wiki's own entries, set before they are mapped. Absent: none. */
  readonly corrections?: readonly Correction[];
  /** Absent: `gunOf`. */
  readonly mapOf?: MapEntry;
  /** The Condition Overload (Mechanic) page's attack catalog, set before the overrides. Absent: none. */
  readonly conditionOverload?: readonly CatalogRow[];
  /** The pages that list Incarnon forms' evolutions, set before the overrides. Absent: none. */
  readonly evolutions?: readonly EvolutionPage[];
};

export type Imported = {
  readonly weapons: readonly Weapon[];
  /** What the importer couldn't map, and why a weapon didn't pass the schema. */
  readonly notes: readonly Note[];
};

const patched = (mapped: Mapped, overrides: readonly Override[], notes: Notes) =>
  [...overrides, ...THROUGH_BODIES, ...WIDTHS, ...ABILITY_COMBOS]
    .filter(({ weapon }) => weapon === mapped['id'])
    .reduce<Mapped>((weapon, override) => {
      for (const id of staleAttacks(weapon, override)) notes.add('override', `no attack "${id}"`);
      return applyOverride(weapon, override);
    }, mapped);

/**
 * Its notes, with those on the attacks its overrides leave out marked so: an override gives its
 * reason, so they keep no weapon out (Paracyst's harpoon, ABA-436).
 */
const withOmitted = (read: Mapped, overrides: readonly Override[], notes: readonly Note[]) => {
  const ids = overrides
    .filter(({ weapon }) => weapon === read['id'])
    .flatMap(({ omitAttacks = [] }) => omitAttacks);
  const names = [...read.attacks, ...formAttacksOf(read)]
    .filter((attack) => ids.includes(String(attack['id'])))
    .map((attack) => String(attack['name']));
  return notes.map((note) =>
    names.some((name) => note.field.startsWith(`${name}.`))
      ? { ...note, field: `${LEFT_OUT}.${note.field}` }
      : note,
  );
};

/**
 * The weapon as the schema checks it. A form it refuses is left out with a note, and the weapon
 * goes in without it, as it did before its evolutions were read (Gorgon's Auto-Charge, ABA-260).
 */
const parsedOf = (weapon: Mapped, notes: Notes) => {
  const parsed = weaponSchema.safeParse(weapon);
  const issues = (parsed.error?.issues ?? []).filter(({ path }) => path[0] === 'incarnon');
  const { incarnon, ...rest } = weapon;
  if (issues.length === 0 || incarnon === undefined) return parsed;
  const words = issues.map(({ path, message }) => `${path.slice(1).join('.')}: ${message}`);
  notes.add('Incarnon', `left out, as the schema refuses it: ${words.join('; ')}`);
  return weaponSchema.safeParse(rest);
};

/**
 * The weapon as the schema checks it, with only its firing modes that map (ABA-289), and its notes:
 * the schema's problems, and those on the modes left out marked so.
 */
const checked = (key: string, written: Mapped, mine: Note[]) => {
  const own = notesFor(key, mine);
  const issues = weaponSchema.safeParse(written).error?.issues ?? [];
  const { weapon, leftOut } = withModesThatMap(written, mine, issues);
  for (const { field, message } of faultsOn(written, issues, leftOut)) own.add(field, message);
  const parsed = parsedOf(weapon, own);
  for (const { path, message } of parsed.error?.issues ?? []) {
    own.add(`schema.${path.join('.')}`, message);
  }
  return { ...parsed, notes: markedLeftOut(key, mine, leftOut) };
};

/**
 * The wiki's weapons as ours (ABA-155, ABA-156): each mapped, its overrides applied, and checked by the
 * schema, with only its firing modes that map (ABA-289). One that fails it is left out, its problems
 * among the notes.
 */
export const importGuns = (options: GunImport): Imported => {
  const { sources, gameVersion, procs, overrides, corrections = [], mapOf = gunOf } = options;
  const { conditionOverload: catalog = [], evolutions = [] } = options;
  const notes: Note[] = [];
  const weapons = sources
    .flatMap((source) => tablesIn(luaModule(source)))
    .flatMap(([key, gun]) => {
      const mine: Note[] = [];
      const own = notesFor(key, mine);
      const mapped = mapOf(corrected(key, gun, corrections), { notes: own, gameVersion, procs });
      const read = withListedEvolutions(withGunCO(mapped, catalog, own), evolutions, gameVersion);
      const written = withWrittenForm(patched(read, overrides, own), own);
      const parsed = checked(key, written, withOmitted(read, overrides, mine));
      notes.push(...parsed.notes);
      return parsed.success ? [parsed.data] : [];
    });
  return { weapons, notes };
};
