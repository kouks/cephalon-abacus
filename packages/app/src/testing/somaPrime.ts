import type { Polarity } from '@abacus/data/schema/module';

import type { Equipped, SlotState } from '@/mods/slots';

import { moduleOf } from './library';

/** Soma Prime's mods as a grid shows them, for its stories: a build of six Forma. */
export const at = (id: string, rank?: number): Equipped => {
  const mod = moduleOf(id);
  return { mod, rank: rank ?? mod.rank?.max ?? 0 };
};

export const slotsOf = (ids: readonly string[], polarities: readonly (Polarity | undefined)[]) =>
  ids.map((id, index): SlotState => {
    const polarity = polarities[index];
    return { ...(polarity === undefined ? {} : { polarity }), equipped: at(id) };
  });

export const SOMA = [
  'serration',
  'split-chamber',
  'point-strike',
  'vital-sense',
  'hammer-shot',
  'high-voltage',
  'infected-clip',
  'heavy-caliber',
];

export const FORMAED: readonly Polarity[] = [
  'madurai',
  'madurai',
  'madurai',
  'madurai',
  'vazarin',
  'madurai',
  'naramon',
  'madurai',
];
