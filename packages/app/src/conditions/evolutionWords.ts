import type { EvolutionTrigger } from '@abacus/data/schema/evolutionTriggers';

/** The Incarnon evolutions' triggers in words (ABA-484). */
export const EVOLUTION_WORDS: Readonly<Record<EvolutionTrigger, string>> = {
  onReloadFromEmpty: 'on reload from empty',
  whileChanneling: 'with a channeled ability active',
  onPunchThroughHit: 'on a punch through hit',
  whileNoPrimary: 'with no primary equipped',
  whileSprintFast: 'with sprint speed 1.2 or higher',
  onFinisher: 'on finisher',
  whileLowCritChance: 'with critical chance below its line',
  whileStalkerSet: 'with the other Stalker weapons equipped',
  onHeavyAttackKill: 'on heavy attack kill',
  onComboFinalHit: 'on a neutral combo’s final hit',
  onColdKill: 'on kill of an enemy with 3 Cold stacks',
  onSlideKill: 'on slide kill',
  whileFewStatuses: 'on an enemy with under 3 status types',
  whileEnemyElectrified: 'on an enemy with Electricity',
  whileImpaled: 'with enemies impaled by a heavy slam',
};
