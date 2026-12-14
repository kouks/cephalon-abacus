import type { LibraryFile } from '@abacus/data/load/readItems';
import type { Module } from '@abacus/data/schema/module';

/** A user's riven for the Felarx, as `rivenOf` makes it from +136.7% crit chance and +64% multishot. */
export const felarxRiven: Module = {
  id: 'user:felarx-critatis',
  name: 'Felarx Critatis',
  source: 'https://wiki.warframe.com/w/Riven_Mods',
  gameVersion: '44.1.4.1',
  kind: 'riven',
  rank: { max: 8, perRank: 'linear' },
  description: ['+136.7% Critical Chance', '+64% Multishot'],
  compat: { slots: ['primary'], classes: ['shotgun'], families: ['felarx'] },
  effects: [
    { bucket: 'crit.chance', op: 'STACKING_MULTIPLY', value: 1.367 },
    { bucket: 'multishot', op: 'STACKING_MULTIPLY', value: 0.64 },
  ],
};

/** A user's library file of modules, as `userFilesOf` writes one. */
export const userModules = (...items: readonly object[]): LibraryFile => ({
  path: 'user/mods/mods.json',
  text: JSON.stringify({
    schemaVersion: 1,
    gameVersion: '44.1.4.1',
    source: 'https://wiki.warframe.com/w/Riven_Mods',
    items,
  }),
});
