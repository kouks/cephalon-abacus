import { z } from 'zod';

/** What sets an attack apart, which the engine's rules read and effects filter on (BIBLE §4). */
export const attackFlagSchema = z.enum([
  'canHeadshot',
  'canCrit',
  'isAoE',
  'ignoresGunCO',
  'noFactionMods',
  'mergeMultishotHits',
  /** The weapon reloads after each shot, whatever the magazine holds: a spear throw (ABA-436). */
  'reloadsAfter',
  /** A melee heavy attack or heavy slam: × the combo multiplier, and it spends the combo (BIBLE §12). */
  'heavy',
  /** An Incarnon form's: what its perks filter on. The engine sets it on the form's attacks. */
  'incarnon',
  /** A heavy attack on a Tennokai opportunity, which keeps the combo (BIBLE §12). The engine sets it. */
  'tennokai',
  /** A melee slide attack: what Maiming Strike's critical chance reaches (ABA-502). */
  'slide',
  /** A melee slam or heavy slam: what Seismic Wave's damage reaches (ABA-502). */
  'slam',
  /** A slam that a swing of a stance lands: no bonus to base damage reaches it (T-103). The engine sets it. */
  'stanceSlam',
  /** A glaive's bounce explosion, which Volatile Rebound's chance sets off (ABA-442). */
  'bounce',
  /** A heavy attack the combo multiplier doesn't reach, though it spends it: Argo & Vel's (ABA-471). */
  'noCombo',
  /**
   * A cast of an ability with a combo counter: × the combo multiplier, which it doesn't spend, and its
   * combo points are once a cast, however many it hits: Shattered Lash's 20 (ABA-539).
   */
  'abilityCombo',
  /** An attack an augment gives its weapon: Concentrated Arrow's (ABA-529), Wild Frenzy's. */
  'augment',
  /** No mod or ability changes how fast it fires: Wild Frenzy's burst (its page, ABA-535). */
  'fixedFireRate',
  /** It can't be fired while aiming, so nothing that needs aiming reaches it: Wild Frenzy's. */
  'noAiming',
  /**
   * Of the bonuses to its base damage it takes the universal ones alone, as Vex Armor's, and none of
   * melee's own, as Pressure Point's: a Tenet Grigori's Energy Disk (its page, ABA-479).
   */
  'universalDamage',
  /**
   * The other way round: melee's own bonuses to base damage, as Pressure Point's, and none of the
   * universal ones: the Caustacysts' pools (their page, ABA-466).
   */
  'meleeDamage',
  /**
   * Base damage and faction bonuses alone raise its damage, and nothing its critical or status
   * chance: Nightwatch Napalm's fire (its page, ABA-642).
   */
  'baseDamageOnly',
  /**
   * A shot its weapon's attacks send in its Incarnon form alone (Hate's spectral blade, ABA-482): its
   * multishot is 0, and the form's passive gives it its own, as Volatile Rebound does a bounce's.
   */
  'formShot',
  /**
   * The explosion of an enemy the weapon killed, or the cloud it leaves, which makes none of those it
   * kills (ABA-640). The engine sets it.
   */
  'deathExplosion',
]);
