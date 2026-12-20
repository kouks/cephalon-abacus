import { z } from 'zod';

import { attackFlagSchema } from './attackFlag';
import { aoeSchema, beamSchema, falloffSchema, locksOnSchema, spoolSchema } from './attackShapes';
import { damageMapSchema } from './damageType';
import { list, nonNegative, object, positive, positiveInt, slugSchema } from './primitives';

export const attackTriggerSchema = z.enum([
  'semi',
  'auto',
  'autoSpool',
  'burst',
  'charge',
  'held',
  'duplex',
  'active',
]);

const shotTypeSchema = z.enum(['hitscan', 'projectile', 'aoe', 'continuous']);

/**
 * A status the attack always inflicts, whatever its status chance, by its id in statuses.json:
 * Nagantaka's Knockback (Impact). `within` is how near the target has to be: Arca Plasmor's, 14 m.
 */
export const forcedProcSchema = object({
  status: slugSchema,
  count: positive,
  within: positive.exactOptional(),
});

/** Timing and geometry that only some attacks have. */
const optionalShape = {
  chargeTime: positive.exactOptional(),
  /** What follows a charged shot: the fire delay, a reload (bows), or nothing (Lanka). */
  afterCharge: z.enum(['fireDelay', 'reload', 'none']).exactOptional(),
  /** Shots a burst fires: `'magazine'` empties it, a Mag Burst (the wiki's Trigger Type page, ABA-438). */
  burstCount: z.union([positiveInt, z.literal('magazine')]).exactOptional(),
  burstDelay: nonNegative.exactOptional(),
  spool: spoolSchema.exactOptional(),
  falloff: falloffSchema.exactOptional(),
  aoe: aoeSchema.exactOptional(),
  beam: beamSchema.exactOptional(),
  locksOn: locksOnSchema.exactOptional(),
  punchThrough: nonNegative.exactOptional(),
  /**
   * The enemies it goes through whatever its punch-through: `all`, the wiki's Infinite Body Punch
   * Through (the Ignis), or `none`, where mods do nothing (the Torid's form, BIBLE §18).
   */
  throughBodies: z.enum(['all', 'none']).exactOptional(),
  /** Metres across a shot wider than a line, as the wiki gives it: Arca Plasmor's 3 (ABA-597). */
  width: positive.exactOptional(),
  /**
   * Metres of its range and falloff each enemy it punches through takes: Exalted Blade's waves' 15 m,
   * 0.5 s of their flight and 20% of their damage (its wiki page, ABA-569).
   */
  rangePerEnemy: positive.exactOptional(),
  /**
   * The enemies a throw hits, its first among them, before it comes back: a glaive's three bounces
   * (the wiki's Glaive page, BIBLE §18).
   */
  bounces: positiveInt.exactOptional(),
  /** The combo points each hit adds, 1 if absent: its multiplier in a stance table (T-64). */
  comboPoints: nonNegative.exactOptional(),
  range: positive.exactOptional(),
  /** Metres within which a stance's ranged hit of it is × the hit's multiplier, and × 1 beyond (T-86). */
  stanceWithin: positive.exactOptional(),
  projectileSpeed: positive.exactOptional(),
  forcedProcs: list(forcedProcSchema).exactOptional(),
  /** Attacks of the same weapon that this one sets off, by id. */
  linkedAttacks: list(slugSchema).exactOptional(),
  /** Seconds from the shot that sets it off until it goes off, at the stats of that shot (ABA-412). */
  explosionDelay: positive.exactOptional(),
  /** Its hits in all, the first as it lands, the rest `every` s apart: Tysis's DoT ticks (ABA-463). */
  repeats: object({ count: positiveInt, every: positive }).exactOptional(),
  /** How long its statuses last, as a share of their usual time: napalm's Heat, half (ABA-642). */
  statusDuration: positive.exactOptional(),
  /**
   * Only one is out at a time: firing again ends its hits still to come, or sets it off there and
   * then, if it goes off once. The Alternoxes' sphere (their page, ABA-466).
   */
  untilNextShot: z.literal(true).exactOptional(),
  /** Set off only while aiming at this zoom level: the Komorex's explosion, at 3.5x (ABA-439). */
  zoom: positive.exactOptional(),
  /** Set off by a headshot alone, as often as the aim's head share, wherever it lands (ABA-458). */
  onHeadshot: z.literal(true).exactOptional(),
  /** Thrown at each reload's start, not fired: the Catabolysts' grenade (ABA-459). */
  onReload: z.literal(true).exactOptional(),
  /** Swung only as a hit of its weapon's own combo, never alone: Verdilac's wave (ABA-448). */
  inCombo: z.literal(true).exactOptional(),
  /**
   * How Condition Overload's bonuses join the base damage mods, as the wiki's Condition Overload
   * (Mechanic) page lists the attack: times them, not at all, added as a share of them (a charged
   * bow's half, the Pox's 250%), or times them at a share (a Tenet Agendus's disk's fifth). Absent:
   * added in full, or not at all on an AoE attack.
   */
  gunCOMode: z
    .union([
      z.literal('multiplicative'),
      z.literal('none'),
      object({ partial: positive }),
      object({ multiplicative: positive }),
    ])
    .exactOptional(),
  flags: list(attackFlagSchema).exactOptional(),
};

type OptionalField = keyof typeof optionalShape;

/** The fields a trigger or shot type can't do without. */
const REQUIRED_BY: Readonly<Record<string, readonly OptionalField[]>> = {
  charge: ['chargeTime', 'afterCharge'],
  burst: ['burstCount', 'burstDelay'],
  autoSpool: ['spool'],
  aoe: ['aoe'],
  continuous: ['beam'],
};

/** One firing mode of a weapon (BIBLE §4). Chances are fractions, and times are seconds. */
export const attackSchema = object({
  id: slugSchema,
  name: z.string().min(1),
  damage: damageMapSchema,
  trigger: attackTriggerSchema,
  shotType: shotTypeSchema,
  /** 0: none fire unless an effect raises it, a glaive's bounce explosion (ABA-442). */
  multishot: nonNegative,
  critChance: nonNegative,
  /** 0 on attacks that can't crit. */
  critMultiplier: nonNegative,
  statusChance: nonNegative,
  fireRate: positive,
  /** Ammo one shot uses. */
  ammoCost: nonNegative,
  ...optionalShape,
}).superRefine((attack, context) => {
  for (const reason of [attack.trigger, attack.shotType]) {
    for (const field of (REQUIRED_BY[reason] ?? []).filter((key) => attack[key] === undefined)) {
      context.addIssue({ code: 'custom', path: [field], message: `"${reason}" needs ${field}` });
    }
  }
});

export type Attack = z.infer<typeof attackSchema>;
