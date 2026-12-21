import { slugOf } from './read';

/** The partitions of `Module:Enemies/data`, one a faction, in the module's order. */
export const ENEMY_PARTITIONS = [
  'grineer',
  'corpus',
  'infestation',
  'orokin',
  'sentient',
  'stalker',
  'narmer',
  'themurmur',
  'techrot',
  'scaldra',
  'anarchs',
  'sumpdazannah',
  'fornaxdrowners',
  'unaffiliated',
] as const;

export type EnemyPartition = (typeof ENEMY_PARTITIONS)[number];

/** The weapons an Incarnon Genesis fits, by the family its page names: guns, then melee. */
const GENESIS = [
  'Angstrum',
  'Atomos',
  'Ballistica',
  'Boar',
  'Boltor',
  'Braton',
  'Bronco',
  'Burston',
  'Cestra',
  'Dera',
  'Despair',
  'Dread',
  'Dual Toxocyst',
  'Furis',
  'Gammacor',
  'Gorgon',
  'Kunai',
  'Lato',
  'Latron',
  'Lex',
  'Miter',
  'Paris',
  'Sicarus',
  'Soma',
  'Strun',
  'Stug',
  'Sybaris',
  'Torid',
  'Vasto',
  'Vectis',
  'Zylok',
  'Ack & Brunt',
  'Anku',
  'Bo',
  'Ceramic Dagger',
  'Destreza',
  'Dual Ichor',
  'Furax',
  'Hate',
  'Magistar',
  'Nami Solo',
  'Obex',
  'Okina',
  'Sibear',
  'Skana',
];

/**
 * The pages that list an Incarnon weapon's evolutions (ABA-260), by the file each is saved as:
 * each Genesis's, and the Onos's, Praedos's, Ruvox's and Thalys's own (ABA-483, ABA-485).
 */
export const EVOLUTION_PAGES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    GENESIS.map((name) => [slugOf(name), `${name.replaceAll(' ', '_')}_Incarnon_Genesis`]),
  ),
  onos: 'Onos',
  praedos: 'Praedos',
  ruvox: 'Ruvox',
  thalys: 'Thalys',
};

/**
 * The revision of the wiki's Riven Mods page the riven stats are read from (ABA-342). Its numbers
 * moved four times on 10 Dec 2026, so a newer one comes in as a change of its own: set it, then
 * `pnpm data:wiki` and `pnpm data:update`.
 */
export const RIVEN_REVISION = 2831449;

export type SavedModule =
  | 'primary'
  | 'secondary'
  | 'melee'
  | 'mods'
  | 'arcanes'
  | `enemies/${EnemyPartition}`
  | 'enemyBodyParts'
  | 'conditionOverload'
  | 'stances'
  | 'rivenMods'
  | `evolutions/${string}`;

/** The wiki's pages the importers read, by the name of the file each is saved as. */
const PAGES: Readonly<Record<SavedModule, string>> = {
  primary: 'Module:Weapons/data/primary',
  secondary: 'Module:Weapons/data/secondary',
  melee: 'Module:Weapons/data/melee',
  mods: 'Module:Mods/data',
  arcanes: 'Module:Arcane/data',
  ...(Object.fromEntries(
    ENEMY_PARTITIONS.map((name) => [`enemies/${name}`, `Module:Enemies/data/${name}`]),
  ) as Record<`enemies/${EnemyPartition}`, string>),
  enemyBodyParts: 'Enemy_Body_Parts',
  conditionOverload: 'Condition_Overload_(Mechanic)',
  stances: 'Module:Stances/data',
  rivenMods: 'Riven_Mods',
  ...Object.fromEntries(
    Object.entries(EVOLUTION_PAGES).map(([name, page]) => [`evolutions/${name}`, page]),
  ),
};

/** Every page `pnpm data:wiki` saves. */
export const SAVED_MODULES = Object.keys(PAGES) as readonly SavedModule[];

/** The weapon data modules (`Module:Weapons/data/<name>`). */
export const WIKI_MODULES = [
  'primary',
  'secondary',
  'melee',
] as const satisfies readonly SavedModule[];

/** The modules of guns, which `gunOf` maps; `melee` is `meleeOf`'s. */
export const GUN_MODULES = ['primary', 'secondary'] as const satisfies readonly WikiModule[];

export type WikiModule = (typeof WIKI_MODULES)[number];

/** The page on the wiki. */
export const wikiPage = (name: SavedModule): string => PAGES[name] ?? name;

/** The page's raw source: Riven Mods' at its pinned revision, the rest's latest. */
export const wikiModuleUrl = (name: SavedModule): string =>
  `https://wiki.warframe.com/w/${wikiPage(name)}?action=raw${name === 'rivenMods' ? `&oldid=${String(RIVEN_REVISION)}` : ''}`;

/** The file it is saved as in `packages/importers/wiki/`: a module's Lua, or an article's wikitext. */
export const wikiFile = (name: SavedModule): string =>
  `${name}.${wikiPage(name).startsWith('Module:') ? 'lua' : 'wiki'}`;
