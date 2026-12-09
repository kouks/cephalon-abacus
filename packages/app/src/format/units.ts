/** What a number field or slider counts (ABA-176). */
export type Unit = 'count' | 'percent' | 'metre' | 'second' | 'multiplier' | 'perSecond';

type UnitFormat = {
  /** How the field shows and reads its number. */
  readonly format: Intl.NumberFormatOptions;
  /** What follows the number, outside the field, where the format can't write it. */
  readonly suffix?: string;
  /** The unit's name, which a screen reader hears with the label in place of the suffix. */
  readonly spoken?: string;
};

/**
 * Percentages are fractions, as everywhere in the engine: the field shows 0.285 as 28.5% and
 * reads "28.5%" back as 0.285. Metres, seconds, multipliers and rates are numbers with a suffix.
 */
export const UNITS: Readonly<Record<Unit, UnitFormat>> = {
  count: { format: { maximumFractionDigits: 0 } },
  percent: { format: { style: 'percent', maximumFractionDigits: 1 } },
  metre: { format: { maximumFractionDigits: 1 }, suffix: 'm', spoken: 'metres' },
  second: { format: { maximumFractionDigits: 2 }, suffix: 's', spoken: 'seconds' },
  multiplier: { format: { maximumFractionDigits: 2 }, suffix: 'x', spoken: 'multiplier' },
  perSecond: { format: { maximumFractionDigits: 2 }, suffix: '/s', spoken: 'a second' },
};

/** A value as its field shows it: `28.5%`, `12 m`, `2.2x`. */
export const formatUnit = (value: number, unit: Unit): string => {
  const { format, suffix } = UNITS[unit];
  const text = new Intl.NumberFormat('en-US', format).format(value);
  if (suffix === undefined) return text;
  return suffix === 'x' || suffix === '/s' ? `${text}${suffix}` : `${text} ${suffix}`;
};
