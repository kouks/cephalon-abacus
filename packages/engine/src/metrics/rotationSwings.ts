import { must } from '@abacus/data/assert';
import type { Attack } from '@abacus/data/schema/attack';
import type { StanceHit } from '@abacus/data/schema/stance';

import type { Combo } from '@/build/combo';
import { comboCount, isHeavy } from '@/build/combo';
import type { Loadout } from '@/build/loadout';
import { stanceAttackOf } from '@/build/stanceHit';
import { reachesTarget } from '@/resolve/factors/rangeFactor';
import type { HitTrace } from '@/trace/hitTrace';

import type { AttackMetrics, Fight } from './attackMetrics';
import { attackMetrics, tracesOf } from './attackMetrics';
import type { ByMultiplier } from './rotationCount';
import type { TimedCombo } from './comboOf';
import { swingSeconds } from './stanceCombo';

export type Setting = { readonly loadout: Loadout; readonly combo: Combo; readonly fight: Fight };

/** An attack a swing lands, at the stance hit it is, if it is one. */
type Landing = { readonly attack: Attack; readonly stance?: StanceHit };

/** A swing of a rotation: what it lands, and its place and seconds in a stance combo, if one. */
export type Swing = {
  readonly landings: readonly Landing[];
  readonly place?: number;
  readonly seconds?: number;
};

/** One step of a rotation's cycle: a swing at one multiplier, or its heavy attack. */
export type RotationStep = {
  readonly attackId: string;
  /** Its place in the stance combo, from 0. Absent: no stance, or the heavy attack. */
  readonly swing?: number;
  /** The combo multiplier it is at. */
  readonly combo: number;
  /** How many of it a cycle has: in expected value, a share of one. */
  readonly count: number;
  /** Seconds each takes. */
  readonly seconds: number;
  readonly perShot: number;
  /** What its procs deal over time (BIBLE §8). */
  readonly dot: number;
  /** Every hit of one of it. */
  readonly trace: readonly HitTrace[];
  /** A Tennokai heavy attack, which keeps the counter (BIBLE §12). Absent: not one. */
  readonly tennokai?: true;
};

const metricsAt = (setting: Setting, { attack, stance }: Landing, count: number) => {
  const { loadout, combo, fight } = setting;
  const at = {
    ...loadout,
    combo: { ...combo, count },
    ...(stance === undefined ? {} : { stance }),
  };
  return attackMetrics(at, attack, fight);
};

/**
 * What a hit adds: its attack's points for each pellet that gets to the enemy, and the chance of one
 * more, at the chance it adds any, as a fight counts them.
 */
export const pointsOf = (setting: Setting, landing: Landing) => {
  const { attack } = landing;
  const own = metricsAt(setting, landing, setting.combo.initial).shots[0];
  if (own === undefined || isHeavy(attack)) return 0;
  const landed = own.shot.hits.filter(({ hit }) => reachesTarget(hit.trace.factors));
  const { chance, gain = 1 } = setting.combo;
  const each = gain * ((attack.comboPoints ?? 1) + chance);
  return each * own.shot.pellets * landed.reduce((sum, { share }) => sum + share, 0);
};

/** Seconds a swing takes: its stance's, or its attack's own. */
const secondsOf = ({ seconds }: Swing, { rates }: AttackMetrics) =>
  seconds ?? 1 / rates.effectiveFireRate;

/**
 * What a swing adds: the points of everything it lands, and a companion's hits while it lasts
 * (Tandem Bond). shortcut: none of those while the heavy attack lasts, which a fight counts.
 */
export const swingPoints = (setting: Setting, swing: Swing) => {
  const { perSecond = 0, initial } = setting.combo;
  const first = must(swing.landings[0], 'A swing lands something');
  const fed = perSecond === 0 ? 0 : secondsOf(swing, metricsAt(setting, first, initial));
  return swing.landings.reduce((sum, each) => sum + pointsOf(setting, each), perSecond * fed);
};

/** A rotation's swings: the firing mode's, or a stance combo's in order (BIBLE §12). */
export const swingsOf = (setting: Setting, swing: Attack, stance: TimedCombo | undefined) => {
  if (stance === undefined) return [{ landings: [{ attack: swing }] }];
  const times = swingSeconds({ loadout: setting.loadout, attack: swing }, stance) ?? [];
  return stance.swings.map(({ hits }, place): Swing => {
    const seconds = must(times[place], 'A timed combo times every swing');
    const landings = hits.map((hit) => ({
      attack: stanceAttackOf(swing, hit, setting.loadout.weapon),
      stance: hit,
    }));
    return { landings, place, seconds };
  });
};

const sum = (metrics: readonly AttackMetrics[], of: (each: AttackMetrics) => number) =>
  metrics.reduce((total, each) => total + of(each), 0);

/** A swing at a multiplier: everything it lands at it, as many of it as a cycle has. */
export const stepOf = (setting: Setting, swing: Swing, { multiplier, count }: ByMultiplier) => {
  const metrics = swing.landings.map((each) => metricsAt(setting, each, comboCount(multiplier)));
  const first = must(metrics[0], 'A swing lands something');
  const step: RotationStep = {
    attackId: first.attackId,
    ...(swing.place === undefined ? {} : { swing: swing.place }),
    combo: multiplier,
    count,
    seconds: secondsOf(swing, first),
    perShot: sum(metrics, ({ perShot }) => perShot),
    dot: sum(metrics, ({ dot }) => dot.perShot),
    trace: metrics.flatMap(tracesOf),
  };
  return step;
};
