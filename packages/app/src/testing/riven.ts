import { rivenOf } from '@abacus/data/riven/rivenOf';

/** T-90's Felarx riven, from the stats the game showed: a user's item, as a riven always is. */
const made = rivenOf({
  id: 'user:felarx-riven',
  name: 'Felarx Critatis',
  gameVersion: '44.1.4.1',
  slot: 'primary',
  classes: ['shotgun'],
  family: 'felarx',
  stats: [
    { stat: 'multishot', shown: 136.7 },
    { stat: 'weakPointDamage', shown: 276 },
    { stat: 'toxin', shown: 110.1 },
    { stat: 'critChance', shown: -88.7 },
  ],
});
if (!made.ok) throw new Error(made.problems.join('\n'));

export const felarxRiven = made.module;
