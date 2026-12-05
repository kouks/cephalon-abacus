import type { Attack } from '@abacus/data/schema/attack';

import type { Combo } from '@/build/combo';
import { comboCount, isHeavy } from '@/build/combo';
import type { Loadout } from '@/build/loadout';
import type { Warning } from '@/build/types';
import { reachesTarget } from '@/resolve/factors/rangeFactor';
import type { HitTrace } from '@/trace/hitTrace';

import type { AttackMetrics, Fight } from './attackMetrics';
import { attackMetrics, tracesOf } from './attackMetrics';
import { rotationHeavy } from './firingModes';
import type { ByMultiplier } from './rotationCount';
import { steadyCounts } from './rotationCount';

/** One step of a rotation's cycle: its swings at one multiplier, or its heavy attack. */
export type RotationStep = {
  readonly attackId: string;
  /** The combo multiplier it is at. */
  readonly combo: number;
  /** How many of it a cycle has: in expected value, a share of one. */
  readonly count: number;
  /** Seconds each takes. */
  readonly seconds: number;
  readonly perShot: number;
  /** What its procs deal over time (BIBLE §8). */
  readonly dot: number;
  /** Every hit of one of its shots. */
  readonly trace: readonly HitTrace[];
};

/** A melee rotation once it is steady (BIBLE §12): swings until a multiplier, then a heavy attack. */
export type Rotation = {
  /** The combo multiplier its heavy attack waits for. */
  readonly heavyAt: number;
  readonly steps: readonly RotationStep[];
  /** Seconds from one heavy attack to the next. */
  readonly cycleTime: number;
  readonly perCycle: number;
  readonly dps: number;
  /** The same of what its procs deal over time, apart (BIBLE §8). */
  readonly dot: { readonly perCycle: number; readonly dps: number };
};

type Setting = { readonly loadout: Loadout; readonly combo: Combo; readonly fight: Fight };

const metricsAt = ({ loadout, combo, fight }: Setting, attack: Attack, count: number) =>
  attackMetrics({ ...loadout, combo: { ...combo, count } }, attack, fight);

/** What a shot's own hits add: its attack's points for each that gets to the enemy, and the chance of one more. */
const pointsOf = ({ shots: [own] }: AttackMetrics, attack: Attack, { chance }: Combo) => {
  if (own === undefined || isHeavy(attack)) return 0;
  const landed = own.shot.hits.filter(({ hit }) => reachesTarget(hit.trace.factors));
  return ((attack.comboPoints ?? 1) + chance) * landed.reduce((sum, { share }) => sum + share, 0);
};

const stepOf = (metrics: AttackMetrics, combo: number, count: number): RotationStep => ({
  attackId: metrics.attackId,
  combo,
  count,
  seconds: 1 / metrics.rates.effectiveFireRate,
  perShot: metrics.perShot,
  dot: metrics.dot.perShot,
  trace: tracesOf(metrics),
});

/** A step for each multiplier an attack is at, as many of it as a cycle has. */
const stepsOf = (setting: Setting, attack: Attack, counts: readonly ByMultiplier[]) =>
  counts.map(({ multiplier, count }) =>
    stepOf(metricsAt(setting, attack, comboCount(multiplier)), multiplier, count),
  );

const sum = (steps: readonly RotationStep[], of: (step: RotationStep) => number) =>
  steps.reduce((total, step) => total + step.count * of(step), 0);

const totalsOf = (heavyAt: number, steps: readonly RotationStep[]): Rotation => {
  const cycleTime = sum(steps, ({ seconds }) => seconds);
  const perCycle = sum(steps, ({ perShot }) => perShot);
  const dot = sum(steps, (step) => step.dot);
  return {
    heavyAt,
    steps,
    cycleTime,
    perCycle,
    dps: perCycle / cycleTime,
    dot: { perCycle: dot, dps: dot / cycleTime },
  };
};

type Rotating = Setting & { readonly swing: Attack; readonly heavy: Attack };

/**
 * Each cycle once steady: swings until the count gets to the one the heavy attack waits for, then
 * the heavy attack at the count they got to. It keeps its share of that and of its own points (a
 * glaive's throw), or the initial combo if more, which grows back at 40 a second before the next
 * swing (BIBLE §12).
 */
const steadyOf = (heavyAt: number, { swing, heavy, ...setting }: Rotating) => {
  const { combo, loadout } = setting;
  const own = pointsOf(metricsAt(setting, heavy, combo.initial), heavy, combo);
  const points = pointsOf(metricsAt(setting, swing, combo.initial), swing, combo);
  if (points === 0) return undefined;
  const whole = loadout.assumptions.heavyKeepsWholeCount ? Math.round : (kept: number) => kept;
  // shortcut: the initial combo is all back by the next swing (40 a second over the heavy attack's
  // delay; Corrupt Charge's 30 takes 0.75 s), as a fight has it; work the regrowth out if one isn't.
  const keep = (count: number) => Math.max(whole(combo.efficiency * (count + own)), combo.initial);
  const climb = { from: combo.initial, to: comboCount(heavyAt), points };
  const { swings, heavies } = steadyCounts(keep, climb, combo.most);
  return totalsOf(heavyAt, [
    ...stepsOf(setting, swing, swings),
    ...stepsOf(setting, heavy, heavies),
  ]);
};

type Asked = { readonly heavyAt: number | undefined; readonly attackId: string };

/**
 * A melee rotation's numbers, in closed form, if the scenario asks for one: none, and a warning,
 * if the weapon has no combo or no heavy attack, its firing mode is one, or its swings never land.
 */
export const rotationOf = (
  { heavyAt, attackId }: Asked,
  { loadout, fight }: Omit<Setting, 'combo'>,
): { readonly rotation?: Rotation; readonly warnings: readonly Warning[] } => {
  if (heavyAt === undefined) return { warnings: [] };
  const { combo, weapon } = loadout;
  const swing = weapon.attacks.find(({ id }) => id === attackId);
  const heavy = swing === undefined ? undefined : rotationHeavy(weapon, swing);
  const rotation =
    combo === undefined || swing === undefined || heavy === undefined
      ? undefined
      : steadyOf(heavyAt, { loadout, combo, fight, swing, heavy });
  return rotation === undefined
    ? { warnings: [{ code: 'noRotation', attackId }] }
    : { rotation, warnings: [] };
};
