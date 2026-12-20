import type { Attack } from '@abacus/data/schema/attack';

import { type BuiltAttack, buildAttack } from './buildAttack';
import type { Equipped } from './equip';
import type { Loadout } from './loadout';
import type { Collected, CollectedEffect, CollectedExplosion, Source } from './types';

/** What the enemies the weapon kills explode with, each at its module's rank (BIBLE §13, §18). */
export const collectExplosions = (
  equipped: readonly Equipped[],
): Pick<Collected, 'deathExplosions'> => ({
  deathExplosions: equipped.flatMap(({ module: { id, name, deathExplosion: at }, share }) => {
    if (at === undefined) return [];
    const damage = Object.fromEntries(
      Object.entries(at.damage).map(([type, amount]) => [type, amount * share]),
    );
    const radius = at.radius * (at.radiusByRank === true ? share : 1);
    const health = at.health && { health: { ...at.health, share: at.health.share * share } };
    return [{ ...at, ...health, damage, radius, source: { id, name } }];
  }),
});

/** The explosion of an enemy with this much max health, as an attack of its own. */
const attackOf = (explosion: CollectedExplosion, maxHealth: number): Attack => {
  const { source, damage, health, radius, fallsOff } = explosion;
  const { type, share } = health ?? { type: 'blast', share: 0 };
  const ofHealth = share * maxHealth;
  return {
    id: source.id,
    name: source.name,
    damage: ofHealth > 0 ? { ...damage, [type]: (damage[type] ?? 0) + ofHealth } : damage,
    trigger: 'active',
    shotType: 'aoe',
    multishot: 1,
    critChance: 0,
    critMultiplier: 0,
    statusChance: 0,
    fireRate: 1,
    ammoCost: 0,
    aoe: { radius, centerPct: 1, edgePct: fallsOff === true ? 0 : 1, curve: 'linear' },
    flags: ['isAoE', 'deathExplosion'],
  };
};

/** Faction bonuses, and what the enemy takes more of, are all that raise it (Acid Shells' page). */
const reachesIt = ({ bucket }: CollectedEffect) =>
  bucket.startsWith('damage.faction') || bucket.startsWith('enemy.');

const onlyWhatReaches = (collected: Collected): Collected => ({
  ...collected,
  effects: collected.effects.filter(reachesIt),
  forcedProcs: [],
  converts: [],
});

/**
 * The explosion of an enemy with this much max health, with what reaches it of the build (BIBLE §18,
 * ABA-640): it can't crit or inflict a status, and no mod changes its radius. It makes the build's
 * extra hits, whose statuses take the build's bonuses as a hit's do.
 */
const builtExplosion = (
  loadout: Loadout,
  explosion: CollectedExplosion,
  maxHealth: number,
): BuiltAttack => {
  const { library, assumptions, collected } = loadout;
  const build = { ...loadout.build };
  const weapon = { ...loadout.weapon, perkHooks: [] };
  delete build.progenitor;
  delete weapon.progenitor;
  const attack = attackOf(explosion, maxHealth);
  const bare = { build, library, weapon, assumptions, collected: onlyWhatReaches(collected) };
  const { procTotals } = buildAttack(loadout, attack);
  return { ...buildAttack(bare, attack), procTotals };
};

/** The explosion of an enemy the weapon killed, and the module that makes it (ABA-640). */
export type Exploding = { readonly source: Source; readonly built: BuiltAttack };

/** What an enemy the weapon kills explodes with, by its max health, where a mod makes it. */
export const explosionsBy = (loadout: Loadout) => {
  const { deathExplosions } = loadout.collected;
  if (deathExplosions.length === 0) return {};
  return {
    explosionsOf: (maxHealth: number): readonly Exploding[] =>
      deathExplosions.map((explosion) => ({
        source: explosion.source,
        built: builtExplosion(loadout, explosion, maxHealth),
      })),
  };
};

/** The explosion of an enemy the weapon killed, which makes none of those it kills. */
export const isDeathExplosion = ({ attack }: BuiltAttack): boolean =>
  attack.flags?.includes('deathExplosion') === true;
