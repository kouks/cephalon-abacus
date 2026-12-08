import type { LuaTable } from '../lua';
import type { Notes } from '../read';
import { field, listAt, lookup, numberAt, slugOf, stringAt } from '../read';

import { readDescription } from './lines';
import { MOD_TYPES } from './vocabulary';

export type ModContext = { readonly notes: Notes; readonly gameVersion: string };

/** Flawed mods are the starter copies, kept out of the groups the rest share. */
const isGrouped = (name: unknown): name is string =>
  typeof name === 'string' && !name.startsWith('Flawed ');

/**
 * The mods it can't be equipped with, as one exclusive group named after the shortest of them:
 * Serration and Amalgam Serration are `serration`. None where it excludes only a Flawed mod.
 */
const groupOf = (mod: LuaTable): string | undefined => {
  const names = [stringAt(mod, 'Name'), ...listAt(mod, 'Incompatible')].filter(isGrouped);
  const [first] = names.toSorted((a, b) => a.length - b.length || a.localeCompare(b));
  return names.length < 2 || first === undefined ? undefined : slugOf(first);
};

/** Its set's id (sets/): "Vigilante Set" is `vigilante`. */
const setOf = (mod: LuaTable): string | undefined => {
  const set = stringAt(mod, 'Set');
  return set === undefined ? undefined : slugOf(set.replace(/ Set$/, ''));
};

/** Its effects and locks from its description; a Warframe mod's stats are the Warframe's. */
const readOf = (mod: LuaTable, isFrame: boolean, notes: Notes) =>
  isFrame ? { effects: [], locks: [] } : readDescription(stringAt(mod, 'Description') ?? '', notes);

/** Its page on the wiki. */
export const sourceOf = (mod: LuaTable, name: string) =>
  `https://wiki.warframe.com/w/${(stringAt(mod, 'Link') ?? name).replaceAll(' ', '_')}`;

/** One of the wiki's mods as ours (ABA-159), for its overrides and then the schema. */
export const modOf = (mod: LuaTable, { notes, gameVersion }: ModContext) => {
  const name = stringAt(mod, 'Name') ?? '';
  const type = lookup(MOD_TYPES, stringAt(mod, 'Type'), { notes, at: 'Type' });
  const { effects, locks } = readOf(mod, type?.frame === true, notes);
  return {
    id: slugOf(name),
    name,
    ...field('uniqueName', stringAt(mod, 'InternalName')),
    source: sourceOf(mod, name),
    gameVersion,
    kind: type?.kind ?? 'mod',
    rank: { max: numberAt(mod, 'MaxRank') ?? 0, perRank: 'linear' },
    ...field('compat', type?.compat),
    ...field('exclusiveGroup', groupOf(mod)),
    ...field('set', setOf(mod)),
    effects,
    ...(locks.length === 0 ? {} : { locks }),
  };
};
