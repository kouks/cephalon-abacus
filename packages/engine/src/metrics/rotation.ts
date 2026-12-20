import { must } from '@abacus/data/assert';
import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import { comboCount, keptCount } from '@/build/combo';
import { meleeFormAt } from '@/build/stats/formAmmo';
import type { Warning } from '@/build/types';

import { rotationHeavies } from './firingModes';
import { steadyCounts } from './rotationCount';
import type { RotationStep, Setting } from './rotationSwings';
import { pointsOf, stepOf, swingPoints, swingsOf } from './rotationSwings';
import { tennokaiSteps } from './rotationTennokai';
import type { TimedCombo } from './comboOf';
import { swungOf, timedCombo } from './comboOf';

export type { RotationStep } from './rotationSwings';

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
  readonly dot: { readonly perCycle: number; readonly dps: number }; /**
   * How often its heavy attack comes in a Tennokai opportunity, which swings a Tennokai heavy attack
   * first (BIBLE §12). Absent: Tennokai isn't enabled.
   */
  readonly tennokai?: number;
};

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

type Rotating = Setting & {
  readonly swing: Attack;
  /** Its heavy attacks, which alternate: a share of each a cycle (ABA-396). */
  readonly heavies: readonly Attack[];
  readonly stance: TimedCombo | undefined;
};

/**
 * Each cycle once steady: swings until the count gets to the one the heavy attack waits for, then
 * the heavy attack at the count they got to. It keeps its share of that and of its own points (a
 * glaive's throw), or the initial combo if more, which grows back at 40 a second before the next
 * swing (BIBLE §12). With a stance, the swings are its combo's, in order from its first. Two heavy
 * attacks alternate, so each is half the cycles (ABA-396).
 */
const steadyOf = (heavyAt: number, { swing, heavies, stance, ...setting }: Rotating) => {
  const { combo, loadout } = setting;
  const swings = swingsOf(setting, swing, stance);
  const points = swings.map((each) => swingPoints(setting, each));
  if (points.every((each) => each === 0)) return undefined;
  const heavy = must(heavies[0], 'A rotation has a heavy attack');
  const own = pointsOf(setting, { attack: heavy });
  const whole = loadout.assumptions.heavyKeepsWholeCount;
  // shortcut: the initial combo is all back by the next swing (40 a second over the heavy attack's
  // delay; Corrupt Charge's 30 takes 0.75 s), as a fight has it; work the regrowth out if one isn't.
  const full = comboCount(combo.most);
  const keep = (count: number) =>
    Math.max(keptCount(combo.efficiency * Math.min(count + own, full), whole), combo.initial);
  const restarts = loadout.assumptions.heavyRestartsCombo;
  const climb = { from: combo.initial, to: comboCount(heavyAt, combo.most), points, restarts };
  const counts = steadyCounts(keep, climb, combo.most);
  const climbed = counts.swings.map((each) =>
    stepOf(setting, must(swings[each.swing], 'Its swing'), each),
  );
  const tennokai = tennokaiSteps(setting, { heavy, swings: climbed, heavies: counts.heavies });
  const totals = totalsOf(heavyAt, [
    ...climbed,
    ...tennokai.steps,
    ...heavies.flatMap((attack) =>
      counts.heavies.map((each) =>
        stepOf(
          setting,
          { landings: [{ attack }] },
          { ...each, count: each.count / heavies.length },
        ),
      ),
    ),
  ]);
  return { ...totals, ...(tennokai.share === undefined ? {} : { tennokai: tennokai.share }) };
};

type Asked = {
  readonly heavyAt: Scenario['build']['heavyAt'];
  readonly attackId: string;
  readonly stance?: Scenario['build']['stance'];
};

type Rotated = { readonly rotation?: Rotation; readonly warnings: readonly Warning[] };

/**
 * A heavy attack only for a melee form has no steady rotation: one a form's duration, which the
 * closed form leaves out, as it does the time the form takes to turn on (BIBLE §14). A warning if
 * the weapon has no melee form, which a fight then does no heavy attack for.
 */
const forForm = ({ weapon }: Setting['loadout']): Rotated => ({
  warnings: meleeFormAt(weapon) === undefined ? [{ code: 'noMeleeForm', weaponId: weapon.id }] : [],
});

/**
 * A melee rotation's numbers, in closed form, if the scenario asks for one: none, and a warning,
 * if the weapon has no combo or no heavy attack, its firing mode is one, or its swings never land.
 */
export const rotationOf = (
  { heavyAt, attackId, stance }: Asked,
  { loadout, fight }: Omit<Setting, 'combo'>,
): Rotated => {
  if (heavyAt === undefined) return { warnings: [] };
  if (heavyAt === 'form') return forForm(loadout);
  const { combo, weapon } = loadout;
  const swing = weapon.attacks.find(({ id }) => id === attackId);
  const heavies = swing === undefined ? [] : rotationHeavies(weapon, swing);
  const rotation =
    combo === undefined || swing === undefined || heavies.length === 0
      ? undefined
      : steadyOf(heavyAt, {
          ...{ loadout, combo, fight, swing, heavies },
          stance: timedCombo(swungOf(stance, { weapon, attackId }).swung, loadout),
        });
  return rotation === undefined
    ? { warnings: [{ code: 'noRotation', attackId }] }
    : { rotation, warnings: [] };
};
