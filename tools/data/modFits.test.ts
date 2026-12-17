import { expect, it } from 'vitest';

import { realLibrary as library } from './realAttack.ts';

/** Arcanes, buffs, debuffs, mission modifiers and shards have tests of their own. */
const OTHERS = new Set(['arcane', 'buff', 'enemyDebuff', 'mission', 'shard']);
const mods = [...library.modules.values()].filter(({ kind }) => !OTHERS.has(kind));

it('fit one kind of weapon each, all of them for an aura, the warframe, or an augment’s weapons', () => {
  const compat = mods.map(
    ({ compat: { slots, classes, tags = [], families, weapons, exceptWeapons } }) => {
      const except = exceptWeapons === undefined ? [] : ['except', ...exceptWeapons];
      const named = [...(families === undefined ? [] : ['family']), ...(weapons ?? []), ...except];
      return [...slots, ':', ...(classes ?? ['any']), ...tags, ...named].join(' ');
    },
  );
  expect([...new Set(compat)].sort()).toEqual([
    'melee : any',
    'melee : any family',
    'melee : any kestrel',
    'melee : glaive',
    'primary : any',
    'primary : any BEAM',
    'primary : any burston-prime',
    'primary : any family',
    'primary : any hek kuva-hek',
    'primary : any paris-prime',
    'primary : any soma-prime',
    'primary : bow crossbow',
    'primary : bow crossbow except lenz prisma-lenz zhuge-prime',
    'primary : bow except artemis-bow artemis-bow-prime kuva-bramma lenz prisma-lenz nataruk nunchasa proboscis-cernos',
    'primary : rifle',
    'primary : rifle bow crossbow launcher sniper speargun',
    'primary : shotgun',
    'primary : sniper',
    'primary secondary melee archgun archmelee companion exalted amp railjack : any',
    'secondary : any BEAM',
    'secondary : any akbronco-prime',
    'secondary : any akstiletto-prime',
    'secondary : any family',
    'secondary : any kunai',
    'secondary : pistol dual-pistol shotgun-sidearm dual-shotgun thrown crossbow tome',
    'secondary : tome',
    'warframe : any',
  ]);
});
