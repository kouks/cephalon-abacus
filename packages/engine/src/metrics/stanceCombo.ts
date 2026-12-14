import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { ComboInput, Stance, StanceHit } from '@abacus/data/schema/stance';

import { buildAttack } from '@/build/buildAttack';
import type { Loadout } from '@/build/loadout';
import { stanceAttackOf } from '@/build/stanceHit';
import type { Warning } from '@/build/types';
import type { HitTrace } from '@/trace/hitTrace';

import type { AttackMetrics, Fight } from './attackMetrics';
import { comboOf, isApproximate, type Swung, swingTimes, swungOf } from './comboOf';
import { attackMetrics, tracesOf } from './attackMetrics';

type Asked = Swung;
type Combo = Stance['combos'][number];

/** One hit of a swing, every time it lands, in closed form. */
export type StanceHitMetrics = {
  readonly multiplier: number;
  readonly count: number;
  readonly damage: number;
  /** What its procs deal over time, apart (BIBLE §8). */
  readonly dot: number;
  readonly trace: readonly HitTrace[];
  /** The hit as an attack, as `byAttack` has the firing modes: what golden fixtures read. */
  readonly attack: AttackMetrics;
};

/** A swing: its hits, and when it starts in the combo and how long it takes, if the combo has a time. */
export type StanceSwing = {
  readonly at?: number;
  readonly seconds?: number;
  readonly hits: readonly StanceHitMetrics[];
  readonly damage: number;
  readonly dot: number;
};

/** A stance's combo once round (BIBLE §12), DoT apart. Its time and DPS need it timed. */
export type StanceCombo = {
  readonly stanceId: string;
  readonly combo: ComboInput;
  readonly swings: readonly StanceSwing[];
  readonly perCombo: number;
  /** Seconds, at the weapon's attack speed: its swings' times at attack speed 1 ÷ attack speed. */
  readonly time?: number;
  readonly dps?: number;
  readonly dot: { readonly perCombo: number; readonly dps?: number };
};

type Setting = { readonly loadout: Loadout; readonly fight: Fight; readonly attack: Attack };

const hitOf = ({ loadout, fight, attack }: Setting, hit: StanceHit): StanceHitMetrics => {
  const metrics = attackMetrics(
    { ...loadout, stance: hit },
    stanceAttackOf(attack, hit, loadout.weapon),
    fight,
  );
  const { multiplier, count } = hit;
  const { perShot: damage, dot } = metrics;
  return { multiplier, count, damage, dot: dot.perShot, trace: tracesOf(metrics), attack: metrics };
};

const sum = <Item>(items: readonly Item[], of: (item: Item) => number) =>
  items.reduce((total, item) => total + of(item), 0);

/** Each swing at its time (BIBLE §12), from the combo's start. */
const swingsOf = (setting: Setting, { swings }: Combo, times: readonly number[] | undefined) =>
  swings.map(({ hits }, index): StanceSwing => {
    const metrics = hits.map((hit) => hitOf(setting, hit));
    const seconds = times?.[index];
    const at = sum(times?.slice(0, index) ?? [], (each) => each);
    return {
      ...(seconds === undefined ? {} : { at, seconds }),
      hits: metrics,
      damage: sum(metrics, ({ damage }) => damage),
      dot: sum(metrics, ({ dot }) => dot),
    };
  });

/**
 * Each swing's seconds at the weapon's attack speed (BIBLE §12): its time at attack speed 1 ÷ attack
 * speed, as the wiki's Stance page has a combo's. None only where the library times no combo.
 */
export const swingSeconds = (
  { loadout, attack }: Pick<Setting, 'loadout' | 'attack'>,
  combo: Combo,
): readonly number[] | undefined => {
  const speed = buildAttack(loadout, attack).stats.fireRate.value;
  return swingTimes(combo, loadout)?.map((time) => time / speed);
};

const comboMetrics = (setting: Setting, asked: Asked, combo: Combo): StanceCombo => {
  const times = swingSeconds(setting, combo);
  const time = times === undefined ? undefined : sum(times, (each) => each);
  const swings = swingsOf(setting, combo, times);
  const perCombo = sum(swings, ({ damage }) => damage);
  const dot = sum(swings, (swing) => swing.dot);
  const perSecond = (damage: number) => (time === undefined ? {} : { dps: damage / time });
  return {
    stanceId: asked.id,
    combo: asked.combo,
    swings,
    perCombo,
    ...(time === undefined ? {} : { time }),
    ...perSecond(perCombo),
    dot: { perCombo: dot, ...perSecond(dot) },
  };
};

/** How a combo is timed, if not by the game or the wiki (ABA-122). */
const timingWarnings = (asked: Asked, combo: Combo, loadout: Loadout): readonly Warning[] => {
  const where = { stanceId: asked.id, combo: asked.combo };
  if (swingTimes(combo, loadout) === undefined) return [{ code: 'untimedCombo', ...where }];
  return isApproximate(combo) ? [{ code: 'approximateComboTime', ...where }] : [];
};

/** What the closed form leaves out of a combo: its time, if it has none, and StatusMultiplier. */
const warningsOf = (
  asked: Asked,
  combo: Combo,
  { loadout, attack }: Setting,
): readonly Warning[] => [
  ...timingWarnings(asked, combo, loadout),
  ...(combo.swings.some(({ hits }) => hits.some((hit) => hit.statusMultiplier !== undefined))
    ? [{ code: 'leftOut', attackId: attack.id, what: 'statusMultiplier' } as const]
    : []),
];

/**
 * A stance's combo in closed form, if the build swings one (BIBLE §12, `swungOf`): each hit is the
 * firing mode's attack at the hit's multipliers. None, and a warning, if the library has no such
 * stance, it is of another class, it has no such combo, or the firing mode isn't the normal attack.
 */
export const stanceOf = (
  stance: Scenario['build']['stance'],
  setting: Setting,
): { readonly stance?: StanceCombo; readonly warnings: readonly Warning[] } => {
  const { loadout, attack } = setting;
  const { swung: asked, warnings: swinging } = swungOf(stance, { ...loadout, attackId: attack.id });
  if (asked === undefined) return { warnings: swinging };
  const { combo, warnings } = comboOf(asked, loadout);
  if (combo === undefined) return { warnings };
  return {
    stance: comboMetrics(setting, asked, combo),
    warnings: warningsOf(asked, combo, setting),
  };
};
