import { z } from 'zod';

import { damageTypeSchema } from './damageType';
import { EVOLUTION_TRIGGERS } from './evolutionTriggers';
import { list, object, positive, positiveInt } from './primitives';

/**
 * What switches a conditional on (BIBLE §13). How many status types are on the target, or the combo
 * tier, are not triggers but variables an effect's value scales with (`statusType`, `comboTier`).
 * Those a fight never meets stay as the scenario sets them (`NEVER_MET`).
 */
const namedTriggerSchema = z.enum([
  'always',
  'onKill',
  'onHeadshot',
  'onWeakPointHit',
  'onWeakPointKill',
  'onCrit',
  /** A hit that neither crits nor procs a status: Laetum's Overwhelming Attrition. */
  'onPlainHit',
  /** A melee attack that isn't heavy hits, once however many hits it makes: Melee Animosity. */
  'onNormalMeleeHit',
  /** A shot of the weapon's own gets to the enemy: once a shot, or once a pellet of a projectile (Split Flights). */
  'onHit',
  /**
   * Hits of the weapon's own that land together, once however many, but once an enemy a projectile
   * hits, or Blast stacks whose fuse runs out: Secondary Enervate (Pavel, ABA-609).
   */
  'onHitTogether',
  /** A hit procs a status, of any type: Spring-Loaded Blade. */
  'onStatus',
  /** Hits that land together have an orange crit or higher, once however many: Secondary Enervate's reset. */
  'onBigCrit',
  'onReload',
  'onShieldBreak',
  'onDamaged',
  'onMeleeKill',
  /** A kill with a Tennokai heavy attack (BIBLE §12): Truth's Flame. */
  'onTennokaiKill',
  /** A kill with the primary weapon, while another is out: Arcane Blade Charger. */
  'onPrimaryKill',
  /** A hit of the player's companion: Vicious Bond's armor strips. */
  'onCompanionHit',
  'onWallLatch',
  'onFinisherKill',
  'onRoll',
  'onAbilityCast',
  /** The wearer's own shields, not the enemy's (`onShieldBreak`): Melee Assimilation. */
  'onOwnShieldBreak',
  /** Swapping to the weapon: Secondary Outburst. */
  'onWeaponSwap',
  /** A weak point kill with the secondary, while another weapon is out: Arcane Pistoleer. */
  'onSecondaryWeakPointKill',
  /** Picking up an energy orb, or a health orb: Arcane Thermodynamic. */
  'onEnergyPickup',
  'onHealthPickup',
  /** Transference into the Warframe, for a melee attack: Magus Aggress. */
  'onTransference',
  /** A Tauron Strike, a stack for each enemy it hits: the Zid-An artifacts. */
  'onTauronStrike',
  /** A kill by the Operator or a Tauron Strike: Zid-An Uskos. */
  'onOperatorKill',
  /** A hit by the weapon's alternate fire, while another attack is the one fired: Exposing Harpoon. */
  'onAltFireHit',
  /** A kill of an enemy with Heat on it: the Topaz Archon Shard. */
  'onHeatKill',
  /** Each 3,000 Overguard the player gains: Arcane Truculence's Viral wave (ABA-518). */
  'onOverguardGained',
  'whileOvershields',
  /** While the player has 90% of their energy or more: Primary Overcharge. */
  'whileEnergyAt90',
  /** While the player's abilities buff allies, a stack a buff on each: Secondary Kinship. */
  'whileBuffingAllies',
  /** While the player is invisible: Arcane Crepuscular. */
  'whileInvisible',
  /** While the enemy is Lifted, which heavy slams do (the Lifted page): Enduring Affliction. */
  'whileLifted',
  /** While the enemy is open to a Mercy kill (the Parazon page): Exploitation. */
  'whileOpenToMercy',
  /** While shots go through the caster's shields, a stack a shield: Electric Shield's Electricity. */
  'whileThroughShields',
  /** While the player's companion attacks, a stack for each hit a second: Tandem Bond. */
  'whileCompanionAttacks',
  /** While the player slides or aim glides: Akimbo Slip Shot. */
  'whileSliding',
  /** While the player is in the air: Zazvat-Kar. */
  'whileAirborne',
  /** While no enemy is within 10 m of the player: Range Advantage. */
  'whileNoEnemyNear',
  /** While the enemy is an Eximus: Eximus Advantage. */
  'whileEximus',
  /** A stack an enemy the ability reaches, as the player counts them: Rift Torrent, Furious Javelin. */
  'perEnemyAffected',
  'whileAiming',
  /**
   * A magazine's first shot: the counter, rounded up, reads one less than its most after it
   * (Primed Chamber's page). A fight sets it shot by shot; elsewhere the scenario does.
   */
  'whileFirstInMagazine',
  /**
   * A magazine's last shot, the one that empties it (Synth Charge's page, ABA-513). A fight sets
   * it shot by shot; elsewhere the scenario does.
   */
  'whileLastInMagazine',
  /**
   * Shooting into the field around the enemy from outside it, which the scenario says: Magnetize's,
   * whose bullets from outside take x3 more (T-123, ABA-393).
   */
  'whileOutsideField',
  'incarnonFormActive',
  ...EVOLUTION_TRIGGERS,
]);

export const triggerSchema = z.union(
  [namedTriggerSchema, z.templateLiteral(['onStatus:', damageTypeSchema])],
  { error: 'Expected a trigger, e.g. "onKill" or "onStatus:cold"' },
);

/** When an effect applies (BIBLE §13). Fields only: the engine gives them meaning. */
export const conditionSchema = object({
  trigger: triggerSchema,
  /** What has to hold as well: Galvanized Scope counts its hits only while aiming. */
  requires: list(triggerSchema).exactOptional(),
  target: z.enum(['self', 'enemy']),
  stacks: object({
    max: positiveInt,
    perTrigger: positiveInt,
    /** How likely each trigger is to give them: Arcane Rage's 15% of headshots. Absent: always. */
    chance: z.number().positive().max(1).exactOptional(),
    /**
     * How stacks run out: `one`, each on its own timer; `all`, a new one renews them all and they go
     * together; `stepped`, a new one renews them all and they go one at a time, the timer starting
     * again after each (the Galvanized pages); `spent`, a new one renews them all and the next attack
     * they reach uses them all (Longbow Sharpshot's "next shot").
     */
    decay: z.enum(['all', 'one', 'stepped', 'spent']),
    /** Seconds. Absent: for the rest of the mission (Melee Crescendo). */
    duration: positive.exactOptional(),
    /**
     * They all go once `resetOn` has been met `resetAfter` times since they last went, once where
     * that is absent: Secondary Enervate's after 6 big crits, Hata-Satya's on a reload. Absent:
     * only as `decay` says.
     */
    resetOn: namedTriggerSchema.exactOptional(),
    resetAfter: positiveInt.exactOptional(),
  }).exactOptional(),
});

export type Trigger = z.infer<typeof triggerSchema>;
export type Condition = z.infer<typeof conditionSchema>;
