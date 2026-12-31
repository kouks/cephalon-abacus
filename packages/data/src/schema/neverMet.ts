import type { Attack } from './attack';
import type { Trigger } from './condition';
import { EVOLUTION_SWITCHES } from './evolutionTriggers';
import type { Weapon } from './weapon';

/**
 * Triggers a fight with one weapon at one enemy never meets, as what the player does or has besides
 * the weapon: their stacks stay as the scenario sets them (BIBLE §13). The engine meets some of them
 * where a fight has what they need: casts (ABA-341), and the kills `killTriggersOf` names.
 */
export const NEVER_MET: ReadonlySet<Trigger> = new Set<Trigger>([
  'onDamaged',
  'onMeleeKill',
  'onTennokaiKill',
  'onPrimaryKill',
  'onCompanionHit',
  'onWallLatch',
  'onFinisherKill',
  'onRoll',
  'onAbilityCast',
  'onOwnShieldBreak',
  'onWeaponSwap',
  'onSecondaryWeakPointKill',
  'onEnergyPickup',
  'onHealthPickup',
  'onTransference',
  'onTauronStrike',
  'onOperatorKill',
  'onAltFireHit',
  'onAltFireKill',
  'onHeatKill',
  'onOverguardGained',
  'whileOvershields',
  'whileEnergyAt90',
  'whileBuffingAllies',
  'whileInvisible',
  'whileLifted',
  'whileOpenToMercy',
  'whileThroughShields',
  'whileCompanionAttacks',
  'whileSliding',
  'whileAirborne',
  'whileNoEnemyNear',
  'whileEximus',
  'perEnemyAffected',
  'whileOutsideField',
  ...EVOLUTION_SWITCHES,
]);

/**
 * What the kills of a fight are besides kills, by the attack its firing mode makes: a melee weapon's
 * are melee kills (ABA-608), and a heavy attack's are heavy attack kills too (ABA-667).
 * shortcut: a rotation's kills count as a light attack's; tell them apart by the hit that killed if
 * a build's numbers ever hang on it.
 */
export const killTriggersOf = (
  { melee }: Pick<Weapon, 'melee'>,
  flags: Attack['flags'],
): readonly Trigger[] => {
  if (melee === undefined) return [];
  return flags?.includes('heavy') === true ? ['onMeleeKill', 'onHeavyAttackKill'] : ['onMeleeKill'];
};
