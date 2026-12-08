/** The wiki's weapon data modules the importers read (`Module:Weapons/data/<name>`). */
export const WIKI_MODULES = ['primary', 'secondary', 'melee'] as const;

/** The modules of guns, which `gunOf` maps; `melee` is `meleeOf`'s. */
export const GUN_MODULES = ['primary', 'secondary'] as const satisfies readonly WikiModule[];

export type WikiModule = (typeof WIKI_MODULES)[number];

/** The module's raw Lua source. */
export const wikiModuleUrl = (name: WikiModule): string =>
  `https://wiki.warframe.com/w/Module:Weapons/data/${name}?action=raw`;
