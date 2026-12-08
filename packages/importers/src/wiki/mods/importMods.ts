import { z } from 'zod';

import { moduleSchema } from '@abacus/data/schema/module';
import type { Module } from '@abacus/data/schema/module';

import { luaModule } from '../lua';
import { merged } from '../overrides';
import type { Note } from '../read';
import { notesFor, tablesIn } from '../read';

import { modOf } from './mod';

/** A hand correction to a mod, with the reason it is right: fields merge, lists replace. */
const modOverrideSchema = z.strictObject({
  mod: z.string().min(1),
  reason: z.string().min(1),
  fields: z.record(z.string(), z.unknown()),
});

export const modOverridesFileSchema = z.strictObject({ overrides: z.array(modOverrideSchema) });

export type ModOverride = z.infer<typeof modOverrideSchema>;

export type ModImport = {
  /** `Module:Mods/data`'s raw Lua. */
  readonly source: string;
  readonly gameVersion: string;
  readonly overrides: readonly ModOverride[];
};

/**
 * The wiki's mods as ours (ABA-159): each mapped, its overrides applied, and checked by the schema.
 * One that fails it is left out, its problems among the notes. Entries the wiki marks to ignore are.
 */
export const importMods = ({ source, gameVersion, overrides }: ModImport) => {
  const notes: Note[] = [];
  const [, table = {}] = tablesIn(luaModule(source)).find(([key]) => key === 'Mods') ?? [];
  const mods = tablesIn(table)
    .filter(([, mod]) => mod['_IgnoreEntry'] !== true)
    .flatMap(([key, mod]): Module[] => {
      const own = notesFor(key, notes);
      const mapped = modOf(mod, { notes: own, gameVersion });
      const patched = overrides
        .filter((override) => override.mod === mapped.id)
        .reduce<Readonly<Record<string, unknown>>>(
          (fields, { fields: changes }) => merged(fields, changes),
          mapped,
        );
      const parsed = moduleSchema.safeParse(patched);
      for (const { path, message } of parsed.error?.issues ?? []) {
        own.add(`schema.${path.join('.')}`, message);
      }
      return parsed.success ? [parsed.data] : [];
    });
  return { mods, notes };
};
