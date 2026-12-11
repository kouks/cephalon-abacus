import { weaponSchema } from '@abacus/data/schema/weapon';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { CatalogRow } from './conditionOverload/catalog';
import { withGunCO } from './conditionOverload/attacks';
import type { Correction } from './corrections';
import { corrected } from './corrections';
import type { GunContext } from './gun';
import { gunOf } from './gun';
import { withWrittenForm } from './incarnon';
import type { LuaTable } from './lua';
import { luaModule } from './lua';
import type { Mapped, Override } from './overrides';
import { applyOverride, staleAttacks } from './overrides';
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
};

export type Imported = {
  readonly weapons: readonly Weapon[];
  /** What the importer couldn't map, and why a weapon didn't pass the schema. */
  readonly notes: readonly Note[];
};

const patched = (mapped: Mapped, overrides: readonly Override[], notes: Notes) =>
  overrides
    .filter(({ weapon }) => weapon === mapped['id'])
    .reduce<Mapped>((weapon, override) => {
      for (const id of staleAttacks(weapon, override)) notes.add('override', `no attack "${id}"`);
      return applyOverride(weapon, override);
    }, mapped);

/**
 * The wiki's weapons as ours (ABA-155, ABA-156): each mapped, its overrides applied, and checked by the
 * schema. One that fails it is left out, its problems among the notes.
 */
export const importGuns = (options: GunImport): Imported => {
  const { sources, gameVersion, procs, overrides, corrections = [], mapOf = gunOf } = options;
  const catalog = options.conditionOverload ?? [];
  const notes: Note[] = [];
  const weapons = sources
    .flatMap((source) => tablesIn(luaModule(source)))
    .flatMap(([key, gun]) => {
      const own = notesFor(key, notes);
      const parsed = weaponSchema.safeParse(
        withWrittenForm(
          patched(
            withGunCO(
              mapOf(corrected(key, gun, corrections), { notes: own, gameVersion, procs }),
              catalog,
              own,
            ),
            overrides,
            own,
          ),
          own,
        ),
      );
      for (const { path, message } of parsed.error?.issues ?? []) {
        own.add(`schema.${path.join('.')}`, message);
      }
      return parsed.success ? [parsed.data] : [];
    });
  return { weapons, notes };
};
