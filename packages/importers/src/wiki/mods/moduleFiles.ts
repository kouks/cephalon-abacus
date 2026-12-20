import type { Module } from '@abacus/data/schema/module';

import { corrected, type Correction } from '../corrections';
import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import { wikiPage } from '../modules';
import type { Note } from '../read';
import { slugOf, stringAt, tablesIn } from '../read';

import type { LeftOutModules, ModImport, ModOverride } from './importMods';
import { importArcanes, importMods } from './importMods';
import type { AugmentTargets } from './modTypes';
import { FILES } from './modTypes';

export type Folder = keyof typeof FILES;

const IMPORTERS = { mods: importMods, arcanes: importArcanes } as const;
const KEYS = { mods: 'Mods', arcanes: 'Arcanes' } as const;

export type ModuleSources = {
  /** Each data module's raw Lua. */
  readonly modules: Readonly<Record<Folder, string>>;
  readonly overrides: Readonly<Record<Folder, readonly ModOverride[]>>;
  /** Modules a person keeps out, each with its reason. Absent: none. */
  readonly leftOut?: Readonly<Partial<Record<Folder, readonly LeftOutModules[]>>>;
  /** Fixes to the wiki's entries (ABA-491). Absent: none. */
  readonly corrections?: Readonly<Partial<Record<Folder, readonly Correction[]>>>;
  /** The library's sets (`sets/`): a piece of another waits for it. */
  readonly sets: ReadonlySet<string>;
  /** The library's weapons: an augment fits one (ABA-522) and goes in `mods/augments.json`. */
  readonly weapons: AugmentTargets;
  readonly gameVersion: string;
};

/** A library file: the envelope every library file has (BIBLE §1). */
export type ModuleFile = {
  readonly schemaVersion: 1;
  readonly gameVersion: string;
  readonly source: string;
  readonly items: readonly Module[];
};

/** Why a module is in its file, or left out. */
export type Outcome = 'mapped' | 'overridden' | 'reviewed' | 'notes' | 'pvp' | 'noSet' | 'warframe';

type Judged = {
  readonly entry: LuaTable;
  readonly notes: readonly Note[];
  readonly overridden: ReadonlySet<string>;
  readonly reviewed: ReadonlySet<string>;
};

/**
 * Conclave mods that PvE takes too: the holster reload mods, since Update 17.9 (the wiki's Tactical
 * Reload page: "usable in both PvE and Conclave").
 */
const IN_PVE: ReadonlySet<string> = new Set(['Tactical Reload', 'Lock and Load', 'Eject Magazine']);

/** One that is out: kept out by a person for a reason, or else waiting for one (ABA-291). */
const outOr = ({ id }: Module, { reviewed }: Judged, waiting: 'notes' | 'warframe'): Outcome =>
  reviewed.has(id) ? 'reviewed' : waiting;

const fromNotes = (module: Module, judged: Judged): Outcome =>
  judged.notes.some((note) => note.weapon === module.name)
    ? outOr(module, judged, 'notes')
    : 'mapped';

/**
 * Whether a module goes in the library (ABA-161): one that maps in full, or whose notes a person has
 * answered with an override. A Conclave mod is for PvP alone; a Warframe mod has no effect on a
 * weapon, so it goes in as a piece of a set, and a piece of a set the library lacks waits for it.
 */
const outcomeOf = (module: Module, judged: Judged, sets: ReadonlySet<string>): Outcome => {
  const { entry, overridden } = judged;
  if (entry['Conclave'] === true && !IN_PVE.has(module.name)) return 'pvp';
  if (module.set !== undefined && !sets.has(module.set)) return 'noSet';
  if (module.set === undefined && module.compat.slots.includes('warframe'))
    return outOr(module, judged, 'warframe');
  return overridden.has(module.id) ? 'overridden' : fromNotes(module, judged);
};

const fileOf = (folder: Folder, entry: LuaTable, weapons: AugmentTargets): string => {
  const type = stringAt(entry, 'Type') ?? '';
  const file = (FILES[folder] as Readonly<Record<string, string | undefined>>)[type];
  return file ?? (weapons.has(type) ? 'augments' : '');
};

/** What a folder's import gives: each module with its file and outcome, and the schema's misses. */
export const judged = (folder: Folder, sources: ModuleSources) => {
  const source = sources.modules[folder];
  const options = {
    source,
    gameVersion: sources.gameVersion,
    overrides: sources.overrides[folder],
    corrections: sources.corrections?.[folder] ?? [],
    augments: sources.weapons,
  } satisfies ModImport;
  const { modules, notes } = IMPORTERS[folder](options);
  const [, table = {}] = tablesIn(luaModule(source)).find(([name]) => name === KEYS[folder]) ?? [];
  const fixed = tablesIn(table).map(([key, entry]) => corrected(key, entry, options.corrections));
  const entries = new Map(fixed.map((entry) => [stringAt(entry, 'Name'), entry]));
  const overridden = new Set(options.overrides.map((override) => override.module));
  const reviewed = new Set((sources.leftOut?.[folder] ?? []).flatMap(({ modules }) => modules));
  const failed = new Set(
    notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
  );
  const each = modules.map((module) => {
    const entry = entries.get(module.name) ?? {};
    return {
      module,
      file: fileOf(folder, entry, sources.weapons),
      outcome: outcomeOf(module, { entry, notes, overridden, reviewed }, sources.sets),
    };
  });
  // Those a person has read among them aren't waiting: a Warframe's augment has no file here.
  return { each, failed: [...failed].filter((name) => !reviewed.has(slugOf(name))).length };
};

/** `library/<folder>/<file>.json` for each file, in the wiki's order. */
export const moduleFiles = (
  folder: Folder,
  sources: ModuleSources,
): Readonly<Record<string, ModuleFile>> => {
  const written = judged(folder, sources).each.filter(
    ({ outcome }) => outcome === 'mapped' || outcome === 'overridden',
  );
  // An augment's file: its `Type` names a weapon, which `FILES` can't list (ABA-522).
  const augments = folder === 'mods' ? ['augments'] : [];
  const files = [...new Set([...Object.values(FILES[folder]), ...augments])];
  return Object.fromEntries(
    files.map((file) => [
      file,
      {
        schemaVersion: 1,
        gameVersion: sources.gameVersion,
        source: `https://wiki.warframe.com/w/${wikiPage(folder)}`,
        items: written.filter((each) => each.file === file).map(({ module }) => module),
      },
    ]),
  );
};
