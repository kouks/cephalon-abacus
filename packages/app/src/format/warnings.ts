import type { Warning } from '@abacus/engine';

import { formatUnit } from './units';

/** An item's name from its id: a mod, an attack, a status. The id itself where it has none. */
export type NameOf = (id: string) => string;

type Sentences = {
  readonly [C in Warning['code']]: (warning: Extract<Warning, { code: C }>, name: NameOf) => string;
};

const LAYERS = { overguard: 'Overguard', shield: 'shields', health: 'health' } as const;

const metres = (value: number) => formatUnit(value, 'metre');

const LEFT_OUT = {
  beamRamp: (attack: string) =>
    `${attack} is counted at its full beam damage, without its ramp-up.`,
  spoolUp: (attack: string) => `${attack} is counted fully spooled up, from its first shot.`,
  mergedStacks: (attack: string) =>
    `${attack}'s Heat procs are counted each on its own, not merged into one instance.`,
  detonationExtras: (attack: string) =>
    `The extra hits off ${attack}'s Blast detonations are left out.`,
  statusMultiplier: (attack: string) => `The stance's status multiplier on ${attack} is left out.`,
  incarnonCharge: (attack: string) =>
    `${attack} is counted from its first shot: the time the gauge takes to fill is left out.`,
  incarnonSwaps: (attack: string) =>
    `${attack}'s numbers leave out the swaps to the Incarnon form: only the fight counts them, in the time to kill and the sample run.`,
  tennokaiWindUp: (attack: string) =>
    `${attack} winds up at its base speed on Tennokai: how much faster it is there is left out.`,
  tennokaiHeavies: (attack: string) =>
    `The heavy attacks on Tennokai opportunities are left out of ${attack}'s numbers: only the fight counts them.`,
} as const;

/** Each engine warning as a sentence, with its data (BIBLE §15: no code the player has to decode). */
const SENTENCES: Sentences = {
  unknownModule: (w, n) => `${n(w.moduleId)} isn't in the library, so it's left out.`,
  duplicateModule: (w, n) => `${n(w.moduleId)} is in the build twice; it counts once.`,
  noElementChosen: (w, n) => `${n(w.moduleId)} adds the element you pick, and none is picked.`,
  exclusiveGroup: (w, n) => `${n(w.moduleId)} can't go with ${n(w.keptId)}, so it's left out.`,
  rankAboveMax: (w, n) =>
    `${n(w.moduleId)} is at rank ${w.rank}, above its most, ${w.max}; it counts at ${w.max}.`,
  lockedBucket: (w, n) =>
    `${n(w.sourceId)} can't change ${n(w.bucket)}: ${n(w.lockedBy)} locks it.`,
  stacksAboveMax: (w, n) =>
    `${n(w.sourceId)} is set to ${w.stacks} stacks; it takes at most ${w.max}.`,
  unusedOverride: (w, n) =>
    w.trigger === 'whileAiming'
      ? `Aiming is one setting for the whole build, so the switch on ${n(w.sourceId)} changes nothing.`
      : `The switch on ${n(w.sourceId)} changes nothing: it has no effect on ${n(w.trigger)}.`,
  unusedElement: (w, n) => `${n(w.sourceId)} is in the element order but adds no element.`,
  noProgenitor: (w, n) => `${n(w.weaponId)} has no progenitor bonus to replace.`,
  unknownAttack: (w, n) =>
    `The weapon has no attack ${n(w.attackId)}, so its first firing mode is shown.`,
  noRotation: (w, n) =>
    `${n(w.attackId)} can't swing into a heavy attack, so there is no rotation.`,
  noMeleeForm: (w, n) =>
    `${n(w.weaponId)} has no Incarnon form a heavy attack turns on, so it does no heavy attack.`,
  unknownStance: (w, n) => `${n(w.stanceId)} isn't in the library, so its combo is left out.`,
  unknownZoom: (w) => `The weapon has no ${w.zoom}x zoom, so its hits are as from the hip.`,
  unknownHook: (w) =>
    `The engine doesn't know the mechanic ${w.hookId} yet, so it changes nothing.`,
  otherClassStance: (w, n) =>
    `${n(w.stanceId)} is a stance for ${n(w.stanceClass)}, not this weapon.`,
  noStanceCombo: (w, n) => `${n(w.stanceId)} has no ${w.combo} combo.`,
  comboNeedsNormalAttack: (w, n) =>
    `${n(w.stanceId)}'s combo swings with the normal attack, so ${n(w.attackId)} swings alone.`,
  untimedCombo: (w, n) => `No one has timed ${n(w.stanceId)}'s ${w.combo} combo, so it has no DPS.`,
  approximateComboTime: (w, n) =>
    `${n(w.stanceId)}'s ${w.combo} combo hasn't been timed in the game; its swings take a typical swing's time.`,
  unknownPart: (w, n) => `The enemy has no ${n(w.part)} to aim at.`,
  unknownStatus: (w, n) => `${n(w.status)} isn't a status, so it's left off the enemy.`,
  ticksAlone: (w, n) =>
    `${n(w.status)}'s stacks tick each on its own, so they have no pulse to show.`,
  statusAboveMost: (w, n) =>
    `${n(w.status)} is set to ${w.stacks} stacks; the enemy takes at most ${w.most}.`,
  outOfRange: (w, n) =>
    `The target is ${metres(w.distance)} away, past ${n(w.attackId)}'s range of ${metres(w.range)}: it deals nothing.`,
  missesTarget: (w, n) =>
    w.radius === 0
      ? `${n(w.attackId)} lands ${metres(w.missBy)} off the target and has no explosion, so it misses.`
      : `${n(w.attackId)} lands ${metres(w.missBy)} off the target, past its ${metres(w.radius)} explosion, so it misses.`,
  missingLayer: (w) =>
    `The enemy has no ${LAYERS[w.layer]} at its level; the hits meet them anyway.`,
  leftOut: (w, n) => LEFT_OUT[w.what](n(w.attackId)),
  enemyLeftOut: (w, n) =>
    `${n(w.enemyId)}'s damage cap per second is left out; its cap per hit counts.`,
};

/** A warning as a sentence a player reads, names in place of ids. */
export const sentenceOf = (warning: Warning, name: NameOf = (id) => id): string =>
  (SENTENCES[warning.code] as (w: Warning, n: NameOf) => string)(warning, name);

type LeftOut = Extract<Warning, { code: 'leftOut' }>['what'];

/**
 * What the per-shot maths leaves out but the fight counts. Every number on screen comes from the fight
 * now the gains do (ABA-462), so the screen doesn't list these: they'd read as wrong beside it.
 */
const FOUGHT: ReadonlySet<LeftOut> = new Set([
  ...['mergedStacks', 'detonationExtras', 'beamRamp', 'spoolUp'],
  ...['incarnonCharge', 'incarnonSwaps', 'tennokaiHeavies'],
] as const);

/** Whether a warning is about something the engine leaves out, rather than the build. */
export const isLeftOut = ({ code }: Warning): boolean =>
  code === 'leftOut' || code === 'enemyLeftOut';

/**
 * An evaluation's warnings the screen lists, all but what only the per-shot maths leaves out: what
 * is wrong with the build, and what the numbers leave out.
 */
export const listedWarnings = (warnings: readonly Warning[]) => {
  const shown = warnings.filter((w) => w.code !== 'leftOut' || !FOUGHT.has(w.what));
  return { problems: shown.filter((w) => !isLeftOut(w)), leftOut: shown.filter(isLeftOut) };
};
