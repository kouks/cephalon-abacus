/**
 * The triggers only Incarnon evolutions name (ABA-484). A fight meets a reload from empty, as every
 * reload in it is; the rest are switches the scenario sets (`EVOLUTION_SWITCHES`).
 */
export const EVOLUTION_TRIGGERS = [
  /** A reload that starts from an empty magazine: Ready Retaliation. */
  'onReloadFromEmpty',
  /** While an ability the player channels is on: Daring Reverie. */
  'whileChanneling',
  /** A hit that punches through an enemy: Gunsmoke Pick-Up, Ruptured Plentitude. */
  'onPunchThroughHit',
  /** With no primary weapon equipped: Lone Gun. */
  'whileNoPrimary',
  /** With sprint speed 1.2 or higher: Deadly Pace. */
  'whileSprintFast',
  /** A finisher: Blood-Anointed. */
  'onFinisher',
  /** With critical chance below the evolution's line, 40% or 50%: Prelude of Might. */
  'whileLowCritChance',
  /** With the Stalker's other two weapons equipped: Dread, Despair and Hate's evolutions. */
  'whileStalkerSet',
  /** A kill with a heavy attack: Weighted Impetus. */
  'onHeavyAttackKill',
  /** A hit with a neutral combo's final move: Ronin's Rush. */
  'onComboFinalHit',
  /** A kill of an enemy with 3 or more Cold stacks: Mounting Avalanche. */
  'onColdKill',
  /** A kill while sliding: Transfigured Momentum. */
  'onSlideKill',
  /** Against an enemy with fewer than 3 status types: Spiteful Defilement. */
  'whileFewStatuses',
  /** Against an enemy with Electricity on it: Stormburst. */
  'whileEnemyElectrified',
  /** With enemies on the spikes of Ruvox's heavy slam in its form: Vulnerability Serum (ABA-485). */
  'whileImpaled',
] as const;

export type EvolutionTrigger = (typeof EVOLUTION_TRIGGERS)[number];

/** Those a fight never meets, which stay as the scenario sets them. */
export const EVOLUTION_SWITCHES: readonly EvolutionTrigger[] = EVOLUTION_TRIGGERS.filter(
  (trigger) => trigger !== 'onReloadFromEmpty',
);
