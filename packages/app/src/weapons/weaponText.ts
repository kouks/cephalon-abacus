import type { Attack } from '@abacus/data/schema/attack';
import { USER_PREFIX } from '@abacus/data/schema/primitives';
import type { Weapon } from '@abacus/data/schema/weapon';
import { slotSchema } from '@abacus/data/schema/weaponClass';
import type { AttackMetrics, StatStep } from '@abacus/engine';

import { isHolstered } from '@/conditions/holster';
import { formatDamage, formatRate, formatSeconds, formatShare, formatStat } from '@/format/numbers';
import { formatUnit } from '@/format/units';
import type { Option } from '@/ui/options';

import { type SumBlock, sumsOf, type Units } from './statSums';

type Stat = {
  readonly base: number;
  readonly value: number;
  readonly steps: readonly StatStep[];
};

/** A stat as the card lists it: base → modded. */
export type StatRow = {
  readonly label: string;
  readonly base: string;
  readonly value: string;
  readonly isChanged: boolean;
  /** A damage type, a part of the damage above it. */
  readonly isPart?: boolean;
  /** Where a changed stat's value comes from, base first (ABA-583). */
  readonly sums?: readonly SumBlock[];
};

/** A stat's row, and its sums where the build changes it. */
const rowOf = (label: string, stat: Stat, units: Units): StatRow => {
  const [base, value] = [units.format(stat.base), units.format(stat.value)];
  const isChanged = base !== value;
  const hasSums = isChanged && stat.steps.length > 0;
  return { label, base, value, isChanged, ...(hasSums && { sums: sumsOf(stat.steps, units) }) };
};

const STATS: readonly (readonly [
  string,
  (attack: AttackMetrics) => Stat | undefined,
  (value: number) => string,
  // A magazine's whole rounds, but its sums in tenths: 45 × (1 + 30%) is 58.5 before rounding.
  ((value: number) => string)?,
])[] = [
  // Damage as the arsenal totals it: every type after its bonuses, the sum of the type rows under it.
  ['Damage', ({ composition }) => composition.damage, formatStat],
  ['Critical chance', ({ stats }) => stats.critChance, formatShare],
  [
    'Critical multiplier',
    ({ stats }) => stats.critMultiplier,
    (value) => formatUnit(value, 'multiplier'),
  ],
  ['Status chance', ({ stats }) => stats.statusChance, formatShare],
  ['Multishot', ({ stats }) => stats.multishot, formatStat],
  ['Fire rate', ({ stats }) => stats.fireRate, formatRate],
  ['Magazine', ({ stats }) => stats.magazine, formatDamage, formatStat],
  ['Reload', ({ stats }) => (isHolstered(stats) ? undefined : stats.reloadTime), formatSeconds],
  // The reload it replaces → holstered until the magazine is full (BIBLE §9).
  [
    'Reload, holstered',
    ({ stats }) => (isHolstered(stats) ? stats.reloadTime : undefined),
    formatSeconds,
  ],
  [
    'Ammo efficiency',
    ({ stats }) => (stats.ammoEfficiency.value > 0 ? stats.ammoEfficiency : undefined),
    formatShare,
  ],
];

/** A melee weapon's word for a gun's stat, or none where it has no such stat (ABA-384). */
const MELEE_LABELS = new Map([
  ['Fire rate', 'Attack speed'],
  ['Multishot', undefined],
]);

const labelOf = (label: string, isMelee: boolean) =>
  isMelee && MELEE_LABELS.has(label) ? MELEE_LABELS.get(label) : label;

/** Each stat the attack has, base and modded, as the arsenal shows them; a melee weapon's in its words. */
export const statRowsOf = (attack: AttackMetrics, isMelee = false): readonly StatRow[] =>
  STATS.flatMap(([gunLabel, statOf, format, between = format]) => {
    const [label, stat] = [labelOf(gunLabel, isMelee), statOf(attack)];
    if (label === undefined || stat === undefined) return [];
    return [rowOf(label, stat, { format, between })];
  });

/**
 * Each damage type, physical first, then each element as the build combines them (Viral, not Toxin
 * and Cold): the weapon's own damage of it → the arsenal's, its unquantized share of modded damage.
 */
export const typeRowsOf = (attack: AttackMetrics, damage: Attack['damage']): readonly StatRow[] => {
  const total = attack.composition.moddedBase.value;
  return [...attack.composition.types]
    .filter(([, { ratio }]) => ratio > 0)
    .map(([type, { ratio, steps }]) => {
      const stat = { base: damage[type] ?? 0, value: ratio * total, steps };
      const units = { format: formatStat, between: formatStat };
      return { ...rowOf(wordsOf(type), stat, units), isPart: true };
    });
};

/** The damage, then what it is made of, then the rest: a firing mode's rows on the weapon card. */
export const attackRowsOf = (attack: AttackMetrics, damage: Attack['damage'], isMelee = false) => {
  const [total, ...rest] = statRowsOf(attack, isMelee);
  return total === undefined ? rest : [total, ...typeRowsOf(attack, damage), ...rest];
};

const TRIGGERS: Readonly<Record<Attack['trigger'], string>> = {
  semi: 'Semi-auto',
  auto: 'Auto',
  autoSpool: 'Auto, spools up',
  burst: 'Burst',
  charge: 'Charge',
  held: 'Held',
  duplex: 'Duplex',
  active: 'Active',
};

/** A slug in words, sentence case: dual-pistol is "Dual pistol". */
const wordsOf = (slug: string) => {
  const words = slug.replaceAll('-', ' ');
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
};

/** Its classes, its firing mode's trigger and its slot: "Rifle · Auto · Primary". */
export const kindOf = (weapon: Weapon, attackId: string) => {
  const trigger = weapon.attacks.find(({ id }) => id === attackId)?.trigger;
  const parts = [...weapon.class.map(wordsOf), trigger && TRIGGERS[trigger], wordsOf(weapon.slot)];
  return parts.filter((part) => part !== undefined).join(' · ');
};

const bySlotThenName = (a: Weapon, b: Weapon) =>
  slotSchema.options.indexOf(a.slot) - slotSchema.options.indexOf(b.slot) ||
  a.name.localeCompare(b.name);

/** Each weapon as an option under its slot, found by its classes too; the user's own say so. */
export const weaponOptionsOf = (weapons: readonly Weapon[]): readonly Option[] =>
  [...weapons].sort(bySlotThenName).map(({ id, name, slot, class: classes }) => ({
    id,
    label: name,
    section: wordsOf(slot),
    keywords: classes.map(wordsOf).join(' '),
    ...(id.startsWith(USER_PREFIX) && { badge: 'Yours' }),
  }));
