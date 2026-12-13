import type { ComboInput } from '@abacus/data/schema/stance';

import type { LuaTable, LuaValue } from '../lua';
import { wikiPage } from '../modules';
import type { Notes } from '../read';
import { field, isList, isTable, listAt, lookup, numberAt, slugOf, stringAt } from '../read';

import { INPUTS, KINDS, NOT_COMBOS, PHYSICAL, PROCS } from './vocabulary';

type Fields = Readonly<Record<string, unknown>>;
type Combo = Fields & { readonly input: ComboInput; readonly swings: readonly Fields[] };
export type MappedStance = Fields & { readonly id: string; readonly combos: readonly Combo[] };

/** Where in the entry a note is: `Forward Block.Attacks.2.Procs`. */
type At = { readonly notes: Notes; readonly at: string };

/** The lists an attack keeps, an entry each hit. */
const HIT_LISTS = ['Dmg', 'Hits', 'StatusMultiplier', 'Procs', 'Types', ...Object.keys(PHYSICAL)];
const COMBO_KEYS = ['Attacks', 'Duration', 'Image', 'Name'];
const STANCE_KEYS = ['StanceName', 'StancelessStance', 'WeaponType', ...Object.keys(INPUTS)];

/** A note for each key it has no rule for. */
const noteOthers = (table: LuaTable, known: readonly string[], { notes, at }: At) => {
  for (const [key, value] of Object.entries(table)) {
    if (!known.includes(key)) notes.add(`${at}${key}`, value);
  }
};

/** A word of the wiki's, or what stands in its place, as a note shows it. */
const wordOf = (value: LuaValue | undefined) =>
  typeof value === 'string' ? value : JSON.stringify(value);

/** The statuses a hit forces: a name, a list of them, or "" for none. */
const procsOf = (procs: LuaValue | undefined, at: At) => {
  const names = (isList(procs) ? procs : [procs ?? '']).filter((name) => name !== '');
  const statuses = names.flatMap((name) => lookup(PROCS, wordOf(name), at) ?? []);
  return statuses.length === 0
    ? {}
    : { forcedProcs: statuses.map((status) => ({ status, count: 1 })) };
};

const physicalOf = (attack: LuaTable, index: number) => {
  const physical = Object.fromEntries(
    Object.entries(PHYSICAL).flatMap(([key, type]) => {
      const times = listAt(attack, key)[index];
      return times === undefined ? [] : [[type, times]];
    }),
  );
  return Object.keys(physical).length === 0 ? {} : { physical };
};

/** One hit of a swing: its entry in each of the attack's lists, which run side by side. */
const hitOf = (attack: LuaTable, index: number, { notes, at }: At): Fields => {
  const entryOf = (key: string) => listAt(attack, key)[index];
  const kind = lookup(KINDS, wordOf(entryOf('Types') ?? ''), { notes, at: `${at}Types` });
  return {
    multiplier: Number(entryOf('Dmg')) / 100,
    count: entryOf('Hits'),
    ...physicalOf(attack, index),
    ...field('statusMultiplier', entryOf('StatusMultiplier')),
    ...procsOf(entryOf('Procs'), { notes, at: `${at}Procs` }),
    ...field('kind', kind ?? undefined),
  };
};

/** A swing: a hit for each of its `Dmg`, or a note where a list doesn't run beside it. */
const swingOf = (attack: LuaValue, at: At): Fields[] => {
  if (!isTable(attack)) {
    at.notes.add(at.at, attack);
    return [];
  }
  noteOthers(attack, HIT_LISTS, at);
  const hits = listAt(attack, 'Dmg').length;
  for (const key of HIT_LISTS) {
    if (key in attack && listAt(attack, key).length !== hits)
      at.notes.add(`${at.at}${key}`, attack[key]);
  }
  return [{ hits: listAt(attack, 'Dmg').map((_, index) => hitOf(attack, index, at)) }];
};

const comboOf = (input: ComboInput, combo: LuaTable, { notes, at }: At): Combo => {
  noteOthers(combo, COMBO_KEYS, { notes, at });
  const name = stringAt(combo, 'Name');
  return {
    input,
    ...field('name', name === '' ? undefined : name),
    ...field('duration', numberAt(combo, 'Duration')),
    swings: listAt(combo, 'Attacks').flatMap((attack, index) =>
      swingOf(attack, { notes, at: `${at}Attacks.${String(index + 1)}.` }),
    ),
  };
};

/**
 * A class's combos without a stance, from its `StancelessStance` entry in the wiki's
 * Module:Stances/data (ABA-332): a combo for each input it has, and a note for what has no rule.
 */
export const stancelessOf = (
  [name, entry]: readonly [string, LuaTable],
  { notes, gameVersion }: { readonly notes: Notes; readonly gameVersion: string },
): MappedStance => {
  noteOthers(entry, [...STANCE_KEYS, ...NOT_COMBOS], { notes, at: '' });
  return {
    id: `stanceless-${slugOf(name)}`,
    name: `${name} (no stance)`,
    source: `https://wiki.warframe.com/w/${wikiPage('stances')}`,
    gameVersion,
    class: slugOf(stringAt(entry, 'WeaponType') ?? ''),
    stanceless: true,
    combos: Object.entries(INPUTS).flatMap(([word, input]) => {
      const combo = entry[word];
      return isTable(combo) ? [comboOf(input, combo, { notes, at: `${word}.` })] : [];
    }),
  };
};
