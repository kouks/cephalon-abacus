import type { BuiltAttack } from '@/build/buildAttack';
import type { Spawn } from '@/build/spawns';
import { dealtOnLayers } from '@/resolve/dealtOnLayers';
import type { Defence } from '@/resolve/defence';
import { f32Product } from '@/resolve/dot/tick';
import { extraAttackOf } from '@/resolve/extraAttack';
import { extraLanding } from '@/resolve/extraHit';
import { resolveHit } from '@/resolve/resolveHit';
import { withTaken } from '@/resolve/taken';
import { bodyOf } from '@/resolve/target';

import { brokenBy, leftAfter } from './broken';
import { asDrawn } from './drawnTier';
import type { EnemyState } from './enemyState';
import { branchesOf, opened } from './gate';
import { takenFrom } from './enemyState';
import type { Fight, PelletHit } from './pellet';
import { procsAdded } from './procsAdded';
import type { Ticking } from './ticking';

/** The weapon's elemental bonuses from its mods, unquantized: 0.6 + 0.6 + 0.9 for three of them. */
const elementalBonusOf = ({ composition }: BuiltAttack) =>
  composition.elements
    .flatMap(({ parts }) => parts.flatMap(({ sources }) => sources))
    .filter(({ origin }) => origin === 'mod' || origin === 'riven')
    .reduce((sum, { ratio }) => sum + ratio, 0);

type Landed = { readonly state: EnemyState; readonly hits: readonly PelletHit[] };

type Making = {
  readonly ticking: Ticking;
  readonly fight: Fight;
  /** The detonation as the weapon deals it, with the weapon's elemental bonuses. */
  readonly weaponHit: number;
};

type Way = Making & { readonly defence: Defence; readonly weight: number };

/** The extra hit can't crit at any crit chance: the detonation has its crit already. */
const whiteOf = (built: BuiltAttack): BuiltAttack => {
  const flags = (built.attack.flags ?? []).filter((flag) => flag !== 'canCrit');
  return { ...built, attack: { ...built.attack, flags } };
};

/** One spawn's extra hit off the detonation on the enemy one way, white. */
const landedOn = (state: EnemyState, spawn: Spawn, way: Way) => {
  const { ticking, fight, weaponHit, defence } = way;
  const built = withTaken(ticking.built, takenFrom(state, fight.library));
  const part = bodyOf(fight.target);
  const landing = extraLanding({ target: fight.target, part });
  const extra = whiteOf(extraAttackOf(built, spawn, weaponHit));
  const resolved = resolveHit(extra, { ...landing, defence, roller: fight.roller });
  const all = dealtOnLayers(extra, landing, defence);
  const share = ticking.share * way.weight;
  // shortcut: Attrition's split of a white hit stays a mix in Monte Carlo too, until it matters.
  const picked = new Map(all.map((tier) => [tier, share * tier.chance]));
  const { hit, dealt } = asDrawn({ hit: resolved, dealt: all }, picked);
  const trace = { ...hit.trace, t: state.at, pellet: 0, extraOf: spawn.source };
  const forPart = extraAttackOf(ticking.built, spawn, weaponHit);
  const made = { pellet: 0, amount: share, hit: { ...hit, trace }, dealt, built: forPart, part };
  return { made, outcomes: [...picked].map(([tier, amount]) => [amount, tier.left] as const) };
};

/**
 * One spawn's extra hit off the detonation on the enemy as the detonation left it: in the shield
 * gate's window or not, as `landTick` has a tick (T-49), and opening it if it breaks shields.
 */
const landOne = (sofar: Landed, spawn: Spawn, making: Making): Landed => {
  const { state } = sofar;
  const landed = branchesOf(state, making.fight.defence).map(({ defence, weight }) =>
    landedOn(state, spawn, { ...making, defence, weight }),
  );
  const outcomes = landed.flatMap((each) => each.outcomes);
  const left = leftAfter(state.left, outcomes);
  const after = opened({ ...state, left }, brokenBy(state.left, outcomes).shield);
  const hits = landed.map((each) => each.made);
  const scale = making.ticking.built.stats.statusDuration.value;
  const statuses = procsAdded(after, { hits, scale }, making.fight);
  return { state: { ...after, statuses }, hits: [...sofar.hits, ...hits] };
};

/**
 * The extra hits a Blast stack makes as it goes off, of the spawns that detonations set off: Xata's
 * Whisper's share of the detonation, times the weapon's elemental bonuses and faction once more (the
 * wiki's Blast page). None once the enemy is dead.
 */
export const detonationExtras = (state: EnemyState, ticking: Ticking, fight: Fight): Landed => {
  const spawns = ticking.built.spawns.filter(({ offDetonations }) => offDetonations === true);
  const weaponHit = f32Product(ticking.attacker) * (1 + elementalBonusOf(ticking.built));
  return spawns.reduce<Landed>(
    (sofar, spawn) =>
      sofar.state.left.health <= 0 ? sofar : landOne(sofar, spawn, { ticking, fight, weaponHit }),
    { state, hits: [] },
  );
};
