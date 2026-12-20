import type { Trigger } from './condition';
import { EVOLUTION_SWITCHES } from './evolutionTriggers';

/**
 * Triggers a fight with one weapon at one enemy never meets, as what the player does or has besides
 * the weapon: their stacks stay as the scenario sets them (BIBLE §13). The engine meets two of them
 * where a fight has what they need: casts, and a melee weapon, whose kills are melee kills (ABA-341,
 * ABA-424).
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
