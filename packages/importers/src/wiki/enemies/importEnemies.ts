import { z } from 'zod';

import { enemySchema } from '@abacus/data/schema/enemy';
import type { Enemy } from '@abacus/data/schema/enemy';

import { luaModule } from '../lua';
import { merged } from '../overrides';
import type { Note, Notes } from '../read';
import { notesFor, tablesIn } from '../read';

import { bodyPartsTable } from './bodyParts';
import { enemyOf } from './enemy';
import { eximusOf } from './eximus';

/** A hand correction to an enemy, with the reason it is right: fields merge, lists replace. */
const enemyOverrideSchema = z.strictObject({
  /** Its id. */
  enemy: z.string().min(1),
  reason: z.string().min(1),
  fields: z.record(z.string(), z.unknown()),
});

/** An enemy of the library's own that copies another (a Thrax's spectral form), with its reason. */
const additionSchema = z.strictObject({
  /** Its id. */
  enemy: z.string().min(1),
  /** The id of the enemy it copies. */
  from: z.string().min(1),
  reason: z.string().min(1),
  fields: z.record(z.string(), z.unknown()),
});

export const enemyOverridesFileSchema = z.strictObject({
  overrides: z.array(enemyOverrideSchema),
  additions: z.array(additionSchema),
});

export type EnemyOverride = z.infer<typeof enemyOverrideSchema>;
export type EnemyAddition = z.infer<typeof additionSchema>;

export type EnemyImport = {
  /** Each partition of `Module:Enemies/data`'s raw Lua. */
  readonly sources: readonly string[];
  /** The Enemy Body Parts page's raw wikitext. */
  readonly bodyParts: string;
  readonly gameVersion: string;
  readonly overrides: readonly EnemyOverride[];
  readonly additions: readonly EnemyAddition[];
};

type Fields = Readonly<Record<string, unknown>>;

const patchedOf = (mapped: Fields, overrides: readonly EnemyOverride[]) =>
  overrides
    .filter((override) => override.enemy === mapped['id'])
    .reduce<Fields>((fields, { fields: changes }) => merged(fields, changes), mapped);

/** The schema's enemy, or none, with its problems among the notes. */
const checked = (fields: Fields, notes: Notes): Enemy[] => {
  const parsed = enemySchema.safeParse(fields);
  for (const { path, message } of parsed.error?.issues ?? []) {
    notes.add(`schema.${path.join('.')}`, message);
  }
  return parsed.success ? [parsed.data] : [];
};

/** The additions whose enemy this import has, each a copy of it with its fields. */
const addedTo = (enemies: readonly Enemy[], additions: readonly EnemyAddition[], notes: Note[]) =>
  additions.flatMap(({ enemy, from, fields }) => {
    const base = enemies.find(({ id }) => id === from);
    return base === undefined
      ? []
      : checked(merged(base, { ...fields, id: enemy }), notesFor(enemy, notes));
  });

/**
 * The wiki's enemies as ours (ABA-162): each mapped, its overrides applied, and checked by the
 * schema, then its Eximus with its own overrides (ABA-163). One that fails it is left out, its
 * problems among the notes. Then the additions.
 */
export const importEnemies = (options: EnemyImport) => {
  const { sources, bodyParts, gameVersion, overrides } = options;
  const notes: Note[] = [];
  const table = bodyPartsTable(bodyParts);
  const enemies = sources
    .flatMap((source) => tablesIn(luaModule(source)))
    // The wiki's own placeholders, such as "[Wiki Dummy]", aren't enemies.
    .filter(([key]) => !key.startsWith('['))
    .flatMap(([name, entry]): Enemy[] => {
      const own = notesFor(name, notes);
      const base = checked(
        patchedOf(enemyOf(entry, { notes: own, gameVersion, table, key: name }), overrides),
        own,
      );
      const eximus = base.flatMap((enemy) => {
        const fields = eximusOf(entry, enemy);
        return fields === undefined ? [] : [fields];
      });
      return [...base, ...eximus.flatMap((fields) => checked(patchedOf(fields, overrides), own))];
    });
  return { enemies: [...enemies, ...addedTo(enemies, options.additions, notes)], notes };
};
