import type { LuaTable } from '../lua';
import { field, lookup, numberAt, slugOf, stringAt } from '../read';

import { ARCANE_DECAY } from './conditions';
import { readDescription } from './lines';
import type { ModContext } from './mod';
import { descriptionOf, rarityOf, sourceOf } from './mod';

/** A weapon arcane's `Type`: the slot it is equipped on. */
const ARCANE_SLOTS: Readonly<Record<string, readonly string[]>> = {
  Primary: ['primary'],
  Secondary: ['secondary'],
  Melee: ['melee'],
};

/**
 * The slots it fits: a weapon arcane's own, or the weapons a Warframe arcane's text names ("to
 * Primary Weapons"). One that names none has nothing for a weapon, and says so.
 */
const slotsOf = (arcane: LuaTable, named: readonly string[], { notes }: ModContext) => {
  const type = stringAt(arcane, 'Type');
  if (type !== 'Warframe') return lookup(ARCANE_SLOTS, type, { notes, at: 'Type' });
  if (named.length === 0) notes.add('Type', 'a Warframe arcane that names no weapon');
  return named.length === 0 ? undefined : named;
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
  const fits = slotsOf(arcane, slots, context);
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
    ...field('compat', fits === undefined ? undefined : { slots: fits }),
    effects,
  };
};
