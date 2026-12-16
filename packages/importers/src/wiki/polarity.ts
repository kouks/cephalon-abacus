import type { Polarity } from '@abacus/data/schema/module';

import type { LuaTable } from './lua';
import type { Notes } from './read';
import { field, listAt, lookup, stringAt } from './read';

const POLARITIES: Readonly<Record<string, Polarity>> = {
  Madurai: 'madurai',
  Naramon: 'naramon',
  Vazarin: 'vazarin',
  Zenurik: 'zenurik',
  Unairu: 'unairu',
  Penjaga: 'penjaga',
  Umbra: 'umbra',
  Universal: 'universal',
};

/**
 * Words for no polarity. A mod the wiki gives Universal, None or Any costs the same in every slot; a
 * slot of None or blank has none. Vinquibus's second slot is "Aura", which no mod has, so none, and
 * so is Corecracker's "Omni", which its page calls Aura (ABA-491).
 */
const NO_MOD_POLARITY = ['Universal', 'None', 'Any'];
const NO_SLOT_POLARITY = ['', 'None', 'Aura', 'Omni'];

type Words = { readonly none: readonly string[]; readonly notes: Notes; readonly at: string };

const polarityOf = (word: string | undefined, { none, notes, at }: Words) =>
  word === undefined || none.includes(word) ? undefined : lookup(POLARITIES, word, { notes, at });

/** A mod's polarity, absent where it has none. */
export const modPolarityOf = (mod: LuaTable, notes: Notes) =>
  field(
    'polarity',
    polarityOf(stringAt(mod, 'Polarity'), { none: NO_MOD_POLARITY, notes, at: 'Polarity' }),
  );

/** A weapon's slot polarities and its exilus slot's. */
export const slotPolaritiesOf = (weapon: LuaTable, notes: Notes) => {
  const polarities = listAt(weapon, 'Polarities').flatMap((word) => {
    const polarity = polarityOf(typeof word === 'string' ? word : undefined, {
      none: NO_SLOT_POLARITY,
      notes,
      at: 'Polarities',
    });
    return polarity === undefined ? [] : [polarity];
  });
  const exilus = polarityOf(stringAt(weapon, 'ExilusPolarity'), {
    none: NO_SLOT_POLARITY,
    notes,
    at: 'ExilusPolarity',
  });
  return { ...(polarities.length === 0 ? {} : { polarities }), ...field('exilusPolarity', exilus) };
};
