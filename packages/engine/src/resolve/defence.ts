import type { DamageType } from '@abacus/data/schema/damageType';
import type { Adaptation, Attenuation } from '@abacus/data/schema/enemy';
import type { Breakable, DamageTypeRule, Layer } from '@abacus/data/schema/damageTypeRule';

import type { EnemyStat, EnemyStats } from '@/enemy/scaleEnemy';
import type { Rounding } from '@/enemy/whole';

import type { Adapting } from './adaptation';
import type { LayersLeft } from './applyHit';
import type { Cap } from './attenuation';
import { capOf } from './attenuation';
import type { PartsLeft } from './parts';

/** What a hit meets on an enemy: the layer, and the armor on its health (BIBLE §10). */
export type Defence = {
  readonly layer: Layer;
  /** Within its limits: at least 200 and at most 2,700. */
  readonly armor: number;
  /** What it would be over 2,700, where the cap lowered it. */
  readonly uncappedArmor?: number;
  /** How the game keeps armor whole once strips have lowered it (T-48). Absent: with its fraction. */
  readonly armorRounding?: Rounding;
  /** Armor with its fraction, where the game keeps it whole: what strips work from (T-54). */
  readonly armorWithFraction?: number;
  /** What the enemy has left of each layer. Those before the layer the hit meets are gone. */
  readonly left: LayersLeft;
  /**
   * The shields broke under 0.1 s ago, so the shield gate's window is open: a hit meets them though
   * none is left, and 5% of what is not on a weak point reaches health (BIBLE §10, T-49).
   */
  readonly gated?: boolean;
  /** What each type does to each layer, from damageTypes.json. */
  readonly rules: ReadonlyMap<DamageType, DamageTypeRule>;
  /** A boss's cap on what a trigger pull deals (BIBLE §10). Absent: none. */
  readonly attenuation?: Cap;
  /** A Sentient's adaptation, and the types it resists now (BIBLE §10). Absent: it has none. */
  readonly adaptation?: Adapting;
  /** What its parts with health of their own have left (BIBLE §11). Absent: it has none. */
  readonly parts?: PartsLeft;
  /** What it takes less of, besides armor (T-93). Absent: none. */
  readonly reduction?: number;
  /** The armor its level scales from: an Eximus's own base, or its kind's. Absent: none. */
  readonly baseArmor?: number;
  /** The base armor hits took off for good in a fight (ABA-507). Absent: none. */
  readonly shattered?: number;
};

/** Armor at which the square root ends, at 90% (BIBLE §10). */
const MOST_ARMOR = 2700;

/** What armor leaves of a type's damage to health. Above 2,700: 300 ÷ (armor + 300). */
export const armorShare = (armor: number): number => {
  const net = Math.max(armor, 0);
  return net <= MOST_ARMOR ? 1 - 0.9 * Math.sqrt(net / MOST_ARMOR) : 300 / (net + 300);
};

/** The first layer an enemy has at its level, which a hit on a fresh one meets. */
export const firstLayer = (stats: EnemyStats | undefined): Layer => {
  if ((stats?.overguard.value ?? 0) > 0) return 'overguard';
  return (stats?.shield.value ?? 0) > 0 ? 'shield' : 'health';
};

/** Whether the enemy has the layer at its level. The neutral dummy has health alone. */
export const hasLayer = (layer: Layer, stats: EnemyStats | undefined): boolean =>
  layer === 'health' || (stats?.[layer].value ?? 0) > 0;

type Met = {
  /** The layer the scenario names. Absent: the first the enemy has left. */
  readonly layer?: Layer | undefined;
  /** What the scenario says the enemy has left. Absent: all of it. */
  readonly left?: Partial<LayersLeft> | undefined;
  /** The layers that broke at this moment: none is left, and broken shields' gate is open. */
  readonly broken?: readonly Breakable[] | undefined;
  readonly stats: EnemyStats | undefined;
  readonly rules: Defence['rules'];
  /** How the game keeps armor whole, from scaling.json. */
  readonly armorRounding?: Rounding | undefined;
  /** The enemy's cap on what a trigger pull deals. */
  readonly attenuation?: Attenuation | undefined;
  /** The enemy's adaptation, and the types the scenario says it has adapted to. */
  readonly adaptation?: Adaptation | undefined;
  readonly adapted?: Adapting['adapted'] | undefined;
  readonly parts?: PartsLeft | undefined;
  readonly reduction?: number | undefined;
};

/** All of each layer, and endless health on the neutral dummy, which has no stats. */
export const fullOf = (stats: EnemyStats | undefined): LayersLeft => ({
  overguard: stats?.overguard.value ?? 0,
  shield: stats?.shield.value ?? 0,
  health: stats?.health.value ?? Number.POSITIVE_INFINITY,
});

const ORDER: readonly Layer[] = ['overguard', 'shield', 'health'];

/** The first layer an enemy has something left of: health always has. */
export const layerLeft = (left: LayersLeft): Layer =>
  ORDER.find((entry) => entry !== 'health' && left[entry] > 0) ?? 'health';

/** The armor its level scales from: an Eximus's own base, or its kind's. */
const baseArmorOf = (armor: EnemyStat | undefined) => {
  const term = armor?.terms.find(({ name }) => name === 'eximusBase') ?? armor?.terms[0];
  return term === undefined || term.value <= 0 ? {} : { baseArmor: term.value };
};

/** What armor would be over the cap, with its fraction, and how the game keeps it whole, where any applies. */
const armorExtras = (armor: EnemyStat | undefined, armorRounding: Rounding | undefined) => ({
  ...baseArmorOf(armor),
  ...(armor?.uncapped === undefined ? {} : { uncappedArmor: armor.uncapped }),
  ...(armor?.fraction === undefined ? {} : { armorWithFraction: armor.fraction }),
  ...(armorRounding === undefined ? {} : { armorRounding }),
});

/** None of each of these layers. */
const noneOf = (layers: readonly Layer[]) => Object.fromEntries(layers.map((layer) => [layer, 0]));

/** The shield gate's window, open if the shields just broke (T-49). */
const windowOf = (broken: readonly Breakable[]) =>
  broken.includes('shield') ? { gated: true } : {};

const adaptingOf = ({ adaptation: rule, adapted = [], stats }: Met) =>
  rule === undefined
    ? {}
    : { adaptation: { rule, adapted, most: stats?.health.value ?? Number.POSITIVE_INFINITY } };

const partsIn = ({ parts }: Met) => (parts === undefined ? {} : { parts });

const reductionIn = ({ reduction }: Met) => (reduction === undefined ? {} : { reduction });

export const defenceOf = (from: Met): Defence => {
  const { layer, left = {}, stats, rules, armorRounding, broken = [] } = from;
  const full = { ...fullOf(stats), ...left, ...noneOf(broken) };
  const met = layer ?? layerLeft(full);
  const before = ORDER.slice(0, ORDER.indexOf(met));
  return {
    layer: met,
    armor: stats?.armor.value ?? 0,
    left: { ...full, ...noneOf(before) },
    rules,
    ...armorExtras(stats?.armor, armorRounding),
    ...windowOf(broken),
    ...(from.attenuation === undefined ? {} : { attenuation: capOf(from.attenuation, stats) }),
    ...adaptingOf(from),
    ...partsIn(from),
    ...reductionIn(from),
  };
};
