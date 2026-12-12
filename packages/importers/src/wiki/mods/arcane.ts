import type { LuaTable } from '../lua';
import { field, lookup, numberAt, slugOf, stringAt } from '../read';

import { ARCANE_DECAY } from './conditions';
import { readDescription } from './lines';
import type { ModContext } from './mod';
import { descriptionOf, rarityOf, sourceOf } from './mod';

type Compat = { readonly slots: readonly string[]; readonly classes?: readonly string[] };

/** A weapon arcane's `Type`: the slot it is equipped on, and the class, if only one's (ABA-291). */
const ARCANE_COMPAT: Readonly<Record<string, Compat>> = {
  Primary: { slots: ['primary'] },
  Secondary: { slots: ['secondary'] },
  Melee: { slots: ['melee'] },
  Bow: { slots: ['primary'], classes: ['bow'] },
  Shotgun: { slots: ['primary'], classes: ['shotgun'] },
};

/**
 * What it fits: a weapon arcane's slot and class, or the weapons a Warframe arcane's text names ("to
 * Primary Weapons"). One that names none has nothing for a weapon, and says so.
 */
const compatOf = (arcane: LuaTable, named: readonly string[], { notes }: ModContext) => {
  const type = stringAt(arcane, 'Type');
  if (type !== 'Warframe') return lookup(ARCANE_COMPAT, type, { notes, at: 'Type' });
  if (named.length === 0) notes.add('Type', 'a Warframe arcane that names no weapon');
  return named.length === 0 ? undefined : { slots: named };
};

/**
 * One of the wiki's arcanes as ours (ABA-160): every arcane grows linearly, a sixth of its max a
 * rank (CLAUDE.md), and its stacks renew together.
 */
export const arcaneOf = (arcane: LuaTable, context: ModContext) => {
  const { notes, gameVersion } = context;
  const name = stringAt(arcane, 'Name') ?? '';
  const { effects, slots } = readDescription(
    stringAt(arcane, 'Description') ?? '',
    notes,
    ARCANE_DECAY,
  );
  const fits = compatOf(arcane, slots, context);
  return {
    id: slugOf(name),
    name,
    ...field('uniqueName', stringAt(arcane, 'InternalName')),
    source: sourceOf(arcane, name),
    gameVersion,
    kind: 'arcane',
    rank: { max: numberAt(arcane, 'MaxRank') ?? 0, perRank: 'linear' },
    ...rarityOf(arcane, notes),
    ...descriptionOf(arcane),
    ...field('compat', fits),
    effects,
  };
};
