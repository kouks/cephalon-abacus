import { z } from 'zod';

import { enemySchema } from '@abacus/data/schema/enemy';
import type { Enemy } from '@abacus/data/schema/enemy';

import { luaModule } from '../lua';
import { merged } from '../overrides';
import type { Note } from '../read';
import { notesFor, tablesIn } from '../read';

import { bodyPartsTable } from './bodyParts';
import { enemyOf } from './enemy';

/** A hand correction to an enemy, with the reason it is right: fields merge, lists replace. */
const enemyOverrideSchema = z.strictObject({
  /** Its id. */
  enemy: z.string().min(1),
  reason: z.string().min(1),
  fields: z.record(z.string(), z.unknown()),
});

export const enemyOverridesFileSchema = z.strictObject({ overrides: z.array(enemyOverrideSchema) });

export type EnemyOverride = z.infer<typeof enemyOverrideSchema>;

export type EnemyImport = {
  /** Each partition of `Module:Enemies/data`'s raw Lua. */
  readonly sources: readonly string[];
  /** The Enemy Body Parts page's raw wikitext. */
  readonly bodyParts: string;
  readonly gameVersion: string;
  readonly overrides: readonly EnemyOverride[];
};

/**
 * The wiki's enemies as ours (ABA-162): each mapped, its overrides applied, and checked by the
 * schema. One that fails it is left out, its problems among the notes.
 */
export const importEnemies = ({ sources, bodyParts, gameVersion, overrides }: EnemyImport) => {
  const notes: Note[] = [];
  const table = bodyPartsTable(bodyParts);
  const enemies = sources
    .flatMap((source) => tablesIn(luaModule(source)))
    .flatMap(([name, entry]): Enemy[] => {
      const own = notesFor(name, notes);
      const mapped = enemyOf(entry, { notes: own, gameVersion, table });
      const patched = overrides
        .filter((override) => override.enemy === mapped.id)
        .reduce<Readonly<Record<string, unknown>>>(
          (fields, { fields: changes }) => merged(fields, changes),
          mapped,
        );
      const parsed = enemySchema.safeParse(patched);
      for (const { path, message } of parsed.error?.issues ?? []) {
        own.add(`schema.${path.join('.')}`, message);
      }
      return parsed.success ? [parsed.data] : [];
    });
  return { enemies, notes };
};
