import { z } from 'zod';

import { attackFlagSchema } from './attackFlag';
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

const spoolSchema = object({
  shotsToMax: positiveInt,
  /** Share of the full fire rate on the first shot. Absent until someone measures it. */
  startRate: positive.exactOptional(),
  /** What each shot adds to that share, up to all of it (the wiki's Soma Prime: 30%, T-59). */
  perShot: positive.exactOptional(),
});

/** Metres, and the share of the damage that is left at the end. */
const falloffSchema = object({
  start: nonNegative,
  end: positive,
  minPct: nonNegative.max(1),
}).refine(({ start, end }) => start < end, 'Falloff ends further away than it starts');

/** Shares of the damage at the centre and left at the radius; losRequired absent where unknown. */
const aoeSchema = object({
  radius: positive,
  centerPct: positive,
  edgePct: nonNegative,
  losRequired: z.boolean().exactOptional(),
  /**
   * How it falls to its edge. Absent: as a power, as guns' explosions do (T-28 to T-35). `linear`:
   * in a straight line, as slams do (the wiki's Melee page, T-79).
   */
  curve: z.literal('linear').exactOptional(),
}).refine(
  ({ centerPct, edgePct }) => edgePct <= centerPct,
  'An explosion is no stronger at its radius than in its centre',
);

const beamSchema = object({
  rampStartPct: positive,
  rampTime: positive,
  decayDelay: nonNegative,
  decayTime: nonNegative,
  chain: object({ targets: positiveInt, range: positive }).exactOptional(),
});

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
  punchThrough: nonNegative.exactOptional(),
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
   * (Mechanic) page lists the attack: times them, not at all, or added as a share of them (a charged
   * bow's half, the Pox's 250%). Absent: added in full, or not at all on an AoE attack.
   */
  gunCOMode: z
    .union([z.literal('multiplicative'), z.literal('none'), object({ partial: positive })])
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
