import type { Module } from '@abacus/data/schema/module';

import { corrected, type Correction } from '../corrections';
import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import { wikiPage } from '../modules';
import type { Note } from '../read';
import { stringAt, tablesIn } from '../read';

import type { LeftOutModule, ModImport, ModOverride } from './importMods';
import { importArcanes, importMods } from './importMods';

/** The library file each `Type` goes in: `mods/<file>.json`, `arcanes/<file>.json`. */
const FILES = {
  mods: {
    Rifle: 'rifle',
    'Assault Rifle': 'rifle',
    Sniper: 'rifle',
    Shotgun: 'shotgun',
    Primary: 'primary',
    Pistol: 'pistol',
    Melee: 'melee',
    'Thrown Melee': 'melee',
    Warframe: 'warframe',
    Aura: 'aura',
  },
  arcanes: {
    Primary: 'primary',
    Bow: 'primary',
    Shotgun: 'primary',
    Secondary: 'secondary',
    Melee: 'melee',
    Warframe: 'warframe',
  },
} as const satisfies Record<string, Record<string, string>>;

export type Folder = keyof typeof FILES;

const IMPORTERS = { mods: importMods, arcanes: importArcanes } as const;
const KEYS = { mods: 'Mods', arcanes: 'Arcanes' } as const;

export type ModuleSources = {
  /** Each data module's raw Lua. */
  readonly modules: Readonly<Record<Folder, string>>;
  readonly overrides: Readonly<Record<Folder, readonly ModOverride[]>>;
  /** Modules a person keeps out, each with its reason. Absent: none. */
  readonly leftOut?: Readonly<Partial<Record<Folder, readonly LeftOutModule[]>>>;
  /** Fixes to the wiki's entries (ABA-491). Absent: none. */
  readonly corrections?: Readonly<Partial<Record<Folder, readonly Correction[]>>>;
  /** The library's sets (`sets/`): a piece of another waits for it. */
  readonly sets: ReadonlySet<string>;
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

/** One with notes is out, kept out by a person for a reason or not (ABA-291); one without maps. */
/**
 * Conclave mods that PvE takes too: the holster reload mods, since Update 17.9 (the wiki's Tactical
 * Reload page: "usable in both PvE and Conclave").
 */
const IN_PVE: ReadonlySet<string> = new Set(['Tactical Reload', 'Lock and Load', 'Eject Magazine']);

const fromNotes = (module: Module, { notes, reviewed }: Judged): Outcome => {
  if (!notes.some((note) => note.weapon === module.name)) return 'mapped';
  return reviewed.has(module.id) ? 'reviewed' : 'notes';
};

/**
 * Whether a module goes in the library (ABA-161): one that maps in full, or whose notes a person has
 * answered with an override. A Conclave mod is for PvP alone; a Warframe mod has no effect on a
 * weapon, so it goes in as a piece of a set, and a piece of a set the library lacks waits for it.
 */
const outcomeOf = (module: Module, judged: Judged, sets: ReadonlySet<string>): Outcome => {
  const { entry, overridden } = judged;
  if (entry['Conclave'] === true && !IN_PVE.has(module.name)) return 'pvp';
  if (module.set !== undefined && !sets.has(module.set)) return 'noSet';
  if (module.set === undefined && module.compat.slots.includes('warframe')) return 'warframe';
  return overridden.has(module.id) ? 'overridden' : fromNotes(module, judged);
};

const fileOf = (folder: Folder, entry: LuaTable): string =>
  (FILES[folder] as Readonly<Record<string, string>>)[stringAt(entry, 'Type') ?? ''] ?? '';

/** What a folder's import gives: each module with its file and outcome, and the schema's misses. */
export const judged = (folder: Folder, sources: ModuleSources) => {
  const source = sources.modules[folder];
  const options = {
    source,
    gameVersion: sources.gameVersion,
    overrides: sources.overrides[folder],
    corrections: sources.corrections?.[folder] ?? [],
  } satisfies ModImport;
  const { modules, notes } = IMPORTERS[folder](options);
  const [, table = {}] = tablesIn(luaModule(source)).find(([name]) => name === KEYS[folder]) ?? [];
  const fixed = tablesIn(table).map(([key, entry]) => corrected(key, entry, options.corrections));
  const entries = new Map(fixed.map((entry) => [stringAt(entry, 'Name'), entry]));
  const overridden = new Set(options.overrides.map((override) => override.module));
  const reviewed = new Set((sources.leftOut?.[folder] ?? []).map(({ module }) => module));
  const failed = new Set(
    notes.filter(({ field }) => field.startsWith('schema.')).map(({ weapon }) => weapon),
  );
  const each = modules.map((module) => {
    const entry = entries.get(module.name) ?? {};
    return {
      module,
      file: fileOf(folder, entry),
      outcome: outcomeOf(module, { entry, notes, overridden, reviewed }, sources.sets),
    };
  });
  return { each, failed: failed.size };
};

/** `library/<folder>/<file>.json` for each file, in the wiki's order. */
export const moduleFiles = (
  folder: Folder,
  sources: ModuleSources,
): Readonly<Record<string, ModuleFile>> => {
  const written = judged(folder, sources).each.filter(
    ({ outcome }) => outcome === 'mapped' || outcome === 'overridden',
  );
  const files = [...new Set(Object.values(FILES[folder]))];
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
