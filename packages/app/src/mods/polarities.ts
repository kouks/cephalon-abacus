import type { Polarity } from '@abacus/data/schema/module';

/** Each polarity's name, as the game writes it. */
export const POLARITY_NAMES: Readonly<Record<Polarity, string>> = {
  madurai: 'Madurai',
  vazarin: 'Vazarin',
  naramon: 'Naramon',
  zenurik: 'Zenurik',
  unairu: 'Unairu',
  penjaga: 'Penjaga',
  umbra: 'Umbra',
  universal: 'Universal',
};

/** What Forma can give a slot, in the game's order, then Omni Forma's Universal (Update 38.5). */
export const FORMA_POLARITIES: readonly Polarity[] = [
  'madurai',
  'vazarin',
  'naramon',
  'zenurik',
  'unairu',
  'penjaga',
  'umbra',
  'universal',
];
