import type { Attack } from '@abacus/data/schema/attack';
import type { DeathExplosion } from '@abacus/data/schema/deathExplosion';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { type BuiltAttack, buildAttack } from './buildAttack';
import type { Equipped } from './equip';
import type { Loadout } from './loadout';
import type { Collected, CollectedEffect, CollectedExplosion, Source } from './types';

type Wielding = { readonly build: Scenario['build']; readonly weapon: Weapon };

/** What multiplies an explosion's damage, its radius and how long it lasts. */
const scalesOf = (
  { byAbility, doubledFor = [], radiusByRank }: DeathExplosion,
  { share, strength }: Equipped,
  { build, weapon }: Wielding,
) => {
  const { abilityRange = 1, abilityDuration = 1 } = byAbility === true ? build : {};
  const byStrength = byAbility === true ? strength : 1;
  const twice = doubledFor.some((slot) => slot === weapon.slot) ? 2 : 1;
  return {
    damage: share * byStrength * twice,
    radius: (radiusByRank === true ? share : 1) * abilityRange,
    lasting: abilityDuration,
  };
};

/** One that lasts deals its damage as it starts and each whole second after, of those it lasts. */
const ticksOf = (seconds: number | undefined) =>
  seconds === undefined
    ? {}
    : { repeats: { count: Math.max(Math.floor(seconds + TOLERANCE), 1), every: 1 } };

const TOLERANCE = 1e-9;

/** What the enemies the weapon kills explode with, each at its module's rank (BIBLE §13, §18). */
export const collectExplosions = (
  equipped: readonly Equipped[],
  wielding: Wielding,
): Pick<Collected, 'deathExplosions'> => ({
  deathExplosions: equipped.flatMap((each) => {
    const { module, share, rank } = each;
    const { id, name, deathExplosion: at } = module;
    if (at === undefined) return [];
    const scales = scalesOf(at, each, wielding);
    const damage = Object.fromEntries(
      Object.entries(at.damage).map(([type, amount]) => [type, amount * scales.damage]),
    );
    const radius = at.radius * scales.radius;
    const health = at.health && { health: { ...at.health, share: at.health.share * share } };
    const lasts = at.lasts?.[Math.min(rank, at.lasts.length - 1)];
    const ticks = ticksOf(lasts === undefined ? undefined : lasts * scales.lasting);
    return [{ ...at, ...health, ...ticks, damage, radius, source: { id, name } }];
  }),
});

/** The explosion of an enemy with this much max health, as an attack of its own. */
const attackOf = (explosion: CollectedExplosion, maxHealth: number): Attack => {
  const { source, damage, health, radius, fallsOff, repeats } = explosion;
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
    ...(repeats && { repeats }),
    flags: ['isAoE', 'deathExplosion'],
  };
};

/**
 * Faction bonuses, and what the enemy takes more of, are all that raise it (Acid Shells' page): of an
 * ability's, the abilities' own alone, as Roar, for "nothing is affected by any weapon mods"
 * (Contagion Cloud's).
 */
const reachesIt = ({ bucket }: CollectedEffect, { byAbility }: CollectedExplosion) =>
  bucket.startsWith('enemy.') ||
  (byAbility === true ? bucket === 'damage.faction.all' : bucket.startsWith('damage.faction'));

const onlyWhatReaches = (collected: Collected, explosion: CollectedExplosion): Collected => ({
  ...collected,
  effects: collected.effects.filter((effect) => reachesIt(effect, explosion)),
  ...(explosion.byAbility === true ? { spawns: [] } : {}),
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
  const reaching = onlyWhatReaches(collected, explosion);
  const bare = { build, library, weapon, assumptions, collected: reaching };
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
