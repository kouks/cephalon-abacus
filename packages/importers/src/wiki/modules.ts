/** The wiki's data modules the importers read, by the name of the file each is saved as. */
const PAGES = {
  primary: 'Module:Weapons/data/primary',
  secondary: 'Module:Weapons/data/secondary',
  melee: 'Module:Weapons/data/melee',
  mods: 'Module:Mods/data',
  arcanes: 'Module:Arcane/data',
} as const;

export type SavedModule = keyof typeof PAGES;

/** Every module `pnpm data:wiki` saves. */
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

/** The module's page on the wiki. */
export const wikiPage = (name: SavedModule): string => PAGES[name];

/** The module's raw Lua source. */
export const wikiModuleUrl = (name: SavedModule): string =>
  `https://wiki.warframe.com/w/${PAGES[name]}?action=raw`;
