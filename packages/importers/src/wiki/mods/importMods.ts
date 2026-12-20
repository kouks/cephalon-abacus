import { z } from 'zod';

import { moduleSchema } from '@abacus/data/schema/module';
import type { Module } from '@abacus/data/schema/module';

import { type Correction, corrected, correctionSchema } from '../corrections';
import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import { merged } from '../overrides';
import type { Note } from '../read';
import { notesFor, tablesIn } from '../read';

import { arcaneOf } from './arcane';
import type { ModContext } from './mod';
import { modOf } from './mod';
import type { AugmentTargets } from './modTypes';

/** A hand correction to a mod or arcane, with the reason it is right: fields merge, lists replace. */
const modOverrideSchema = z.strictObject({
  /** Its id. */
  module: z.string().min(1),
  reason: z.string().min(1),
  fields: z.record(z.string(), z.unknown()),
});

/** Modules a person has looked at and keeps out, all for one reason (ABA-291, ABA-533). */
const leftOutSchema = z.strictObject({
  modules: z.array(z.string().min(1)).min(1),
  reason: z.string().min(1),
});

export const modOverridesFileSchema = z.strictObject({
  overrides: z.array(modOverrideSchema),
  leftOut: z.array(leftOutSchema).default([]),
  /** Fixes to the wiki's entries, set before they are mapped (ABA-491). */
  corrections: z.array(correctionSchema).default([]),
});

export type LeftOutModules = z.infer<typeof leftOutSchema>;

export type ModOverride = z.infer<typeof modOverrideSchema>;

export type ModImport = {
  /** The data module's raw Lua: `Module:Mods/data` or `Module:Arcane/data`. */
  readonly source: string;
  readonly gameVersion: string;
  readonly overrides: readonly ModOverride[];
  /** Absent: none. */
  readonly corrections?: readonly Correction[];
  /** The library's weapons by name, for an augment's `Type` (ABA-522). Absent: none. */
  readonly augments?: AugmentTargets;
};

type Table = {
  readonly key: 'Mods' | 'Arcanes';
  readonly mapOf: (entry: LuaTable, context: ModContext) => Readonly<Record<string, unknown>>;
};

/**
 * The wiki's mods or arcanes as ours: each mapped, its overrides applied, and checked by the schema.
 * One that fails it is left out, its problems among the notes. Entries the wiki marks to ignore are.
 */
const importModules = (options: ModImport, { key, mapOf }: Table) => {
  const { source, gameVersion, overrides, corrections = [], augments = new Map() } = options;
  const notes: Note[] = [];
  const [, table = {}] = tablesIn(luaModule(source)).find(([name]) => name === key) ?? [];
  const modules = tablesIn(table)
    .filter(([, entry]) => entry['_IgnoreEntry'] !== true)
    .flatMap(([name, entry]): Module[] => {
      const own = notesFor(name, notes);
      const mapped = mapOf(corrected(name, entry, corrections), {
        notes: own,
        gameVersion,
        augments,
      });
      const patched = overrides
        .filter((override) => override.module === mapped['id'])
        .reduce((fields, { fields: changes }) => merged(fields, changes), mapped);
      const parsed = moduleSchema.safeParse(patched);
      for (const { path, message } of parsed.error?.issues ?? []) {
        own.add(`schema.${path.join('.')}`, message);
      }
      return parsed.success ? [parsed.data] : [];
    });
  return { modules, notes };
};

/** The wiki's mods (ABA-159). */
export const importMods = (options: ModImport) =>
  importModules(options, { key: 'Mods', mapOf: modOf });

/** The wiki's arcanes (ABA-160). */
export const importArcanes = (options: ModImport) =>
  importModules(options, { key: 'Arcanes', mapOf: arcaneOf });
