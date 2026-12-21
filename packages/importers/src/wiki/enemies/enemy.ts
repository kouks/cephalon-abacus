import type { LuaTable } from '../lua';
import type { Notes } from '../read';
import {
  field,
  internalNameAt,
  listAt,
  lookup,
  numberAt,
  slugOf,
  stringAt,
  tableAt,
} from '../read';

import type { TablePart, TableRow } from './bodyParts';
import {
  ADAPTATION,
  ADAPTING_KIN,
  BOSS_TYPES,
  FACTIONS,
  HEAVY_TYPE,
  HEADCRIT_FACTIONS,
  KIN_HEADED,
  PROFILES,
  UNSHIELDED,
  VARIANT_PREFIXES,
} from './vocabulary';

export type EnemyContext = {
  readonly notes: Notes;
  readonly gameVersion: string;
  /** The Enemy Body Parts page's rows, by unit. */
  readonly table: ReadonlyMap<string, TableRow>;
  /** Its key in the data: unique where names aren't (Kuva Bailiff, Cannon Battery (Grineer)). */
  readonly key: string;
};

/** Its row in the table: its own, or the one its Corrupted or Narmer variant shares. */
const rowOf = (name: string, table: ReadonlyMap<string, TableRow>) =>
  table.get(name) ??
  VARIANT_PREFIXES.filter((prefix) => name.startsWith(prefix))
    .map((prefix) => table.get(name.slice(prefix.length)))
    .find((row) => row !== undefined);

const HEAD = /^Head: ([\d.]+)x$/;

/**
 * Its head from its `Multis`, where the table doesn't list it: a headshot weak point, with the
 * headcrit where its faction's heads all take it. Anything else needs a person.
 */
const multisOf = (stats: LuaTable, faction: string | undefined, notes: Notes): TablePart[] => {
  const multis = listAt(stats, 'Multis').filter(
    (multi): multi is string => typeof multi === 'string' && multi !== '',
  );
  if (multis.length === 0) notes.add('bodyParts', 'neither the table nor its Multis give them');
  return multis.flatMap((multi) => {
    const head = HEAD.exec(multi)?.[1];
    if (head === undefined) notes.add('Multis', multi);
    if (head === undefined) return [];
    const headcrit = faction !== undefined && HEADCRIT_FACTIONS.has(faction);
    if (!headcrit) notes.add('Multis', `whether its head takes the headcrit: ${multi}`);
    const part = { id: 'head', multiplier: Number(head), countsAs: ['head', 'weakPoint'] as const };
    return [{ ...part, ...(headcrit ? { headcrit: 2 } : {}) }];
  });
};

type Named = { readonly general: LuaTable; readonly stats: LuaTable; readonly faction?: string };

const KIN_HEAD: TablePart = {
  id: 'head',
  multiplier: 3,
  countsAs: ['head', 'weakPoint'],
  headcrit: 2,
};

/** The head of a unit whose faction has its kin's: a boss or a vehicle, out of the Simulacrum, needs a person. */
const headsOf = ({ general, stats, faction }: Named, notes: Notes) =>
  faction !== undefined && KIN_HEADED.has(faction) && general['ExcludedFromSimulacrum'] !== true
    ? [KIN_HEAD]
    : multisOf(stats, faction, notes);

const partsOf = (named: Named, context: EnemyContext) => {
  const row = rowOf(stringAt(named.general, 'Name') ?? '', context.table);
  for (const problem of row?.problems ?? []) context.notes.add('bodyParts', problem);
  return row?.parts ?? [{ id: 'body', multiplier: 1 }, ...headsOf(named, context.notes)];
};

/** The faction it takes damage as: its override, unless that is an internal path. */
const factionWordOf = (general: LuaTable) => {
  const override = stringAt(general, 'FactionDamageOverride');
  return override === undefined || override === '' || override.startsWith('/')
    ? stringAt(general, 'Faction')
    : override;
};

/** A boss's Cold cap and flag, and its role (BIBLE §18): a boss or a heavy, or one of the rest. */
const typeOf = (general: LuaTable) => {
  const type = stringAt(general, 'Type') ?? '';
  if (BOSS_TYPES.has(type)) return { statusCaps: { cold: 4 }, flags: ['boss'], role: 'heavy' };
  return { role: HEAVY_TYPE.test(type) ? 'heavy' : 'fodder' };
};

/** Its stats at its base level: a layer it doesn't list it hasn't. */
const statsOf = (stats: LuaTable) => ({
  ...field('baseLevel', numberAt(stats, 'BaseLevel')),
  ...field('baseHealth', numberAt(stats, 'Health')),
  baseShield: numberAt(stats, 'Shield') ?? 0,
  baseArmor: numberAt(stats, 'Armor') ?? 0,
  baseOverguard: numberAt(stats, 'Overguard') ?? 0,
});

/** Shields on an enemy whose curves don't grow them (Mutalist Alad V): a note. */
const noteShields = (profile: string | undefined, stats: LuaTable, notes: Notes) => {
  if (profile === undefined || !UNSHIELDED.has(profile)) return;
  if ((numberAt(stats, 'Shield') ?? 0) > 0) {
    notes.add('Shield', `shields, which ${profile}'s curves don't grow`);
  }
};

/** One of the wiki's enemies as ours (ABA-162), for its overrides and then the schema. */
export const enemyOf = (entry: LuaTable, context: EnemyContext) => {
  const { notes, gameVersion } = context;
  const general = tableAt(entry, 'General') ?? {};
  const stats = tableAt(entry, 'Stats') ?? {};
  const name = stringAt(general, 'Name') ?? '';
  const faction = lookup(FACTIONS, factionWordOf(general), { notes, at: 'Faction' });
  const profile = lookup(PROFILES, stringAt(general, 'Faction'), { notes, at: 'scaling' });
  noteShields(profile, stats, notes);
  const link = (stringAt(general, 'Link') ?? name).replaceAll(' ', '_');
  return {
    id: slugOf(context.key),
    name,
    ...field('uniqueName', internalNameAt(general)),
    source: `https://wiki.warframe.com/w/${link}`,
    gameVersion,
    ...field('faction', faction),
    ...field('scalingProfile', profile),
    ...statsOf(stats),
    bodyParts: partsOf({ general, stats, ...field('faction', faction) }, context),
    ...field('damageReduction', rowOf(name, context.table)?.reduction),
    ...typeOf(general),
    ...(faction === 'sentient' || ADAPTING_KIN.test(name) ? { adaptation: ADAPTATION } : {}),
  };
};
