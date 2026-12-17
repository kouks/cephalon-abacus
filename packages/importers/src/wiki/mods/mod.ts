import type { LuaTable } from '../lua';
import type { Notes } from '../read';
import { field, internalNameAt, listAt, lookup, numberAt, slugOf, stringAt } from '../read';

import { readDescription } from './lines';
import { modPolarityOf } from '../polarity';

import type { AugmentTargets } from './modTypes';
import { FAMILIES, MOD_TYPES, RARITIES, augmentType } from './modTypes';

export type ModContext = {
  readonly notes: Notes;
  readonly gameVersion: string;
  /** The library's weapons by name, for an augment's `Type` (ABA-522). Absent: none. */
  readonly augments?: AugmentTargets;
};

/** Its `Type`'s slots, classes and kind, or its weapon's, where it is that weapon's augment. */
const typeOf = (mod: LuaTable, { notes, augments }: ModContext) => {
  const type = stringAt(mod, 'Type');
  const weapon = type === undefined ? undefined : augments?.get(type);
  return weapon === undefined
    ? lookup(MOD_TYPES, type, { notes, at: 'Type' })
    : augmentType(weapon);
};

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

/**
 * Its type's compat, and the trigger every firing mode must have where it says so: the Cannonades'
 * "Only compatible with Semi-Auto Trigger", which the wiki's tag `SEMI_AUTO` can't give, as 5 guns
 * have it of the many that fire only semi-auto (ABA-503).
 */
const compatOf = (mod: LuaTable, compat: object | undefined) =>
  compat !== undefined &&
  (stringAt(mod, 'Description') ?? '').includes('Only compatible with Semi-Auto Trigger')
    ? { ...compat, triggers: ['semi'] }
    : compat;

/** Its effects and locks from its description; a Warframe mod's stats are the Warframe's. */
const readOf = (mod: LuaTable, isFrame: boolean, notes: Notes) =>
  isFrame ? { effects: [], locks: [] } : readDescription(stringAt(mod, 'Description') ?? '', notes);

/** Its rarity, if the wiki gives one, and a note where it has no rule for it. */
export const rarityOf = (entry: LuaTable, notes: Notes) => {
  const word = stringAt(entry, 'Rarity');
  return word === undefined ? {} : field('rarity', lookup(RARITIES, word, { notes, at: 'Rarity' }));
};

/** Its description's lines, where it has any, without the game's icons (`<DT_FIRE_COLOR>`). */
export const descriptionOf = (entry: LuaTable) => {
  const lines = (stringAt(entry, 'Description') ?? '')
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/<[A-Z_]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((line) => line !== '');
  return lines.length === 0 ? {} : { description: lines };
};

/** What its card shows besides its name: rarity, family, drain, polarity, its text and exilus. */
const cardOf = (mod: LuaTable, notes: Notes) => ({
  ...rarityOf(mod, notes),
  ...field('family', FAMILIES[stringAt(mod, 'Class') ?? '']),
  ...field('drain', numberAt(mod, 'BaseDrain')),
  ...modPolarityOf(mod, notes),
  ...descriptionOf(mod),
  ...(mod['IsExilus'] === true ? { exilus: true } : {}),
});

/** Its page on the wiki. */
export const sourceOf = (mod: LuaTable, name: string) =>
  `https://wiki.warframe.com/w/${(stringAt(mod, 'Link') ?? name).replaceAll(' ', '_')}`;

/** One of the wiki's mods as ours (ABA-159), for its overrides and then the schema. */
export const modOf = (mod: LuaTable, context: ModContext) => {
  const { notes, gameVersion } = context;
  const name = stringAt(mod, 'Name') ?? '';
  const type = typeOf(mod, context);
  const { effects, locks } = readOf(mod, type?.frame === true, notes);
  return {
    id: slugOf(name),
    name,
    ...field('uniqueName', internalNameAt(mod)),
    source: sourceOf(mod, name),
    gameVersion,
    kind: type?.kind ?? 'mod',
    rank: { max: numberAt(mod, 'MaxRank') ?? 0, perRank: 'linear' },
    ...cardOf(mod, notes),
    ...field('compat', compatOf(mod, type?.compat)),
    ...field('exclusiveGroup', groupOf(mod)),
    ...field('set', setOf(mod)),
    effects,
    ...(locks.length === 0 ? {} : { locks }),
  };
};
