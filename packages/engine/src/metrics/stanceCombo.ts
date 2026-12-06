import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Stance, StanceHit } from '@abacus/data/schema/stance';

import { buildAttack } from '@/build/buildAttack';
import type { Loadout } from '@/build/loadout';
import { stanceAttackOf } from '@/build/stanceHit';
import type { Warning } from '@/build/types';
import type { HitTrace } from '@/trace/hitTrace';

import type { Fight } from './attackMetrics';
import { attackMetrics, tracesOf } from './attackMetrics';

type Asked = NonNullable<Scenario['build']['stance']>;
type Combo = Stance['combos'][number];

/** A combo the wiki times: its seconds at attack speed 1. */
export type TimedCombo = Combo & { readonly duration: number };

/** One hit of a swing, every time it lands, in closed form. */
export type StanceHitMetrics = {
  readonly multiplier: number;
  readonly count: number;
  readonly damage: number;
  /** What its procs deal over time, apart (BIBLE §8). */
  readonly dot: number;
  readonly trace: readonly HitTrace[];
};

/** A swing: its hits, and when it starts in the combo and how long it takes, if the combo has a time. */
export type StanceSwing = {
  readonly at?: number;
  readonly seconds?: number;
  readonly hits: readonly StanceHitMetrics[];
  readonly damage: number;
  readonly dot: number;
};

/** A stance's combo once round (BIBLE §12), DoT apart. Its time and DPS need the wiki's time. */
export type StanceCombo = {
  readonly stanceId: string;
  readonly combo: Asked['combo'];
  readonly swings: readonly StanceSwing[];
  readonly perCombo: number;
  /** Seconds, at the weapon's attack speed: the wiki's time at attack speed 1 ÷ attack speed. */
  readonly time?: number;
  readonly dps?: number;
  readonly dot: { readonly perCombo: number; readonly dps?: number };
};

type Setting = { readonly loadout: Loadout; readonly fight: Fight; readonly attack: Attack };

const hitOf = ({ loadout, fight, attack }: Setting, hit: StanceHit): StanceHitMetrics => {
  const metrics = attackMetrics({ ...loadout, stance: hit }, stanceAttackOf(attack, hit), fight);
  const { multiplier, count } = hit;
  const { perShot: damage, dot } = metrics;
  return { multiplier, count, damage, dot: dot.perShot, trace: tracesOf(metrics) };
};

const sum = <Item>(items: readonly Item[], of: (item: Item) => number) =>
  items.reduce((total, item) => total + of(item), 0);

/** Each swing at an even share of the combo's time (shortcut: the wiki gives the combo's, T-16 times each). */
const swingsOf = (setting: Setting, { swings }: Combo, time: number | undefined) =>
  swings.map(({ hits }, index): StanceSwing => {
    const metrics = hits.map((hit) => hitOf(setting, hit));
    const seconds = time === undefined ? undefined : time / swings.length;
    return {
      ...(seconds === undefined ? {} : { at: index * seconds, seconds }),
      hits: metrics,
      damage: sum(metrics, ({ damage }) => damage),
      dot: sum(metrics, ({ dot }) => dot),
    };
  });

/** A combo's seconds at the weapon's attack speed: the wiki's time at attack speed 1 ÷ attack speed. */
export const comboTime = (
  { loadout, attack }: Pick<Setting, 'loadout' | 'attack'>,
  duration: number,
) => duration / buildAttack(loadout, attack).stats.fireRate.value;

const comboMetrics = (setting: Setting, asked: Asked, combo: Combo): StanceCombo => {
  const time = combo.duration === undefined ? undefined : comboTime(setting, combo.duration);
  const swings = swingsOf(setting, combo, time);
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

/** The combo the scenario asks for, or why there is none. */
const comboOf = (asked: Asked, { library, weapon }: Loadout) => {
  const stanceId = asked.id;
  const stance = library.stances.get(stanceId);
  if (stance === undefined) return { warnings: [{ code: 'unknownStance', stanceId } as const] };
  if (stance.class !== weapon.melee?.stanceClass) {
    return {
      warnings: [{ code: 'otherClassStance', stanceId, stanceClass: stance.class } as const],
    };
  }
  const combo = stance.combos.find(({ input }) => input === asked.combo);
  return combo === undefined
    ? { warnings: [{ code: 'noStanceCombo', stanceId, combo: asked.combo } as const] }
    : { combo, warnings: [] };
};

/**
 * The combo the scenario asks for, if the library has it for this weapon and the wiki times it: a
 * fight and a rotation swing it. Otherwise they swing the firing mode, as `evaluate`'s headline does.
 */
export const timedCombo = (asked: Asked | undefined, loadout: Loadout): TimedCombo | undefined => {
  const combo = asked === undefined ? undefined : comboOf(asked, loadout).combo;
  return combo?.duration === undefined ? undefined : { ...combo, duration: combo.duration };
};

/** What the closed form leaves out of a combo: its time, if the wiki has none, and StatusMultiplier. */
const warningsOf = (asked: Asked, combo: Combo, { id }: Attack): readonly Warning[] => [
  ...(combo.duration === undefined
    ? [{ code: 'untimedCombo', stanceId: asked.id, combo: asked.combo } as const]
    : []),
  ...(combo.swings.some(({ hits }) => hits.some((hit) => hit.statusMultiplier !== undefined))
    ? [{ code: 'leftOut', attackId: id, what: 'statusMultiplier' } as const]
    : []),
];

/**
 * A stance's combo in closed form, if the scenario asks for one (BIBLE §12): each hit is the firing
 * mode's attack at the hit's multipliers. None, and a warning, if the library has no such stance,
 * it is of another class, or it has no such combo.
 */
export const stanceOf = (
  asked: Asked | undefined,
  setting: Setting,
): { readonly stance?: StanceCombo; readonly warnings: readonly Warning[] } => {
  if (asked === undefined) return { warnings: [] };
  const { combo, warnings } = comboOf(asked, setting.loadout);
  if (combo === undefined) return { warnings };
  return {
    stance: comboMetrics(setting, asked, combo),
    warnings: warningsOf(asked, combo, setting.attack),
  };
};
