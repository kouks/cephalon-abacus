import type { BuiltAttack } from '@/build/buildAttack';
import type { Spawn } from '@/build/spawns';
import { dealtOnLayers } from '@/resolve/dealtOnLayers';
import { f32Product } from '@/resolve/dot/tick';
import { extraAttackOf, extraLanding } from '@/resolve/extraHit';
import { resolveHit } from '@/resolve/resolveHit';
import { withTaken } from '@/resolve/taken';
import { bodyOf } from '@/resolve/target';

import { leftAfter } from './broken';
import { asDrawn } from './drawnTier';
import type { EnemyState } from './enemyState';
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

/** One spawn's extra hit off the detonation, white: the detonation has its crit already. */
const landOne = (sofar: Landed, spawn: Spawn, { ticking, fight, weaponHit }: Making): Landed => {
  const { state } = sofar;
  const built = withTaken(ticking.built, takenFrom(state, fight.library));
  const landing = extraLanding({ target: fight.target, part: bodyOf(fight.target) });
  const defence = { ...fight.defence, left: state.left };
  const extra = extraAttackOf(built, spawn, weaponHit);
  const resolved = resolveHit(extra, { ...landing, defence, roller: fight.roller });
  const all = dealtOnLayers(extra, landing, defence);
  const white = all.filter(({ tier }) => tier === 0);
  const picked = new Map(white.map((tier) => [tier, ticking.share]));
  const { hit, dealt } = asDrawn({ hit: resolved, dealt: all }, picked);
  const trace = { ...hit.trace, t: state.at, pellet: 0, extraOf: spawn.source };
  const forPart = extraAttackOf(ticking.built, spawn, weaponHit);
  const made = { pellet: 0, amount: ticking.share, hit: { ...hit, trace }, dealt, built: forPart };
  const left = leftAfter(
    state.left,
    dealt.map((each) => [ticking.share, each.left] as const),
  );
  const scale = ticking.built.stats.statusDuration.value;
  const statuses = procsAdded({ ...state, left }, { hits: [made], scale }, fight);
  return { state: { ...state, left, statuses }, hits: [...sofar.hits, made] };
};

/**
 * The extra hits a Blast stack makes as it goes off, of the spawns that detonations set off: Xata's
 * Whisper's share of the detonation, times the weapon's elemental bonuses and faction once more (the
 * wiki's Blast page). None once the enemy is dead.
 * shortcut: they land outside the shield gate's window, until a test says otherwise.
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
