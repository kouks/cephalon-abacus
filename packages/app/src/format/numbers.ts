const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const precise = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
const hundredths = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const tenths = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const oneDecimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 4 });

/** As the game shows it: 12,345. */
export const formatDamage = (damage: number): string =>
  Number.isFinite(damage) ? whole.format(damage) : 'Unlimited';

/** 2.2x. */
export const formatMultiplier = (multiplier: number): string => `${precise.format(multiplier)}x`;

const signed = (value: number, text: string) => (value < 0 ? text : `+${text}`);

/** +165%, -20%. */
export const formatBonus = (value: number): string => signed(value, percent.format(value));

/** +0.5, for what is added as it is. */
export const formatFlat = (value: number): string => signed(value, precise.format(value));

/** 7.67 s. */
export const formatSeconds = (seconds: number): string => `${hundredths.format(seconds)} s`;

/** 28.5%, for a share of something. */
export const formatShare = (share: number): string => percent.format(share);

/** 50.4, as the arsenal shows a weapon's damage and multishot. */
export const formatStat = (value: number): string => tenths.format(value);

/**
 * 1,047.4: damage part of the way through its factors, where whole numbers would hide a step, and
 * 12.35M from a million on, as in a graph's legend.
 */
export const formatPartial = (damage: number): string =>
  Math.abs(damage) < 1e6 ? oneDecimal.format(damage) : short.format(damage);

/** 8.33/s. */
export const formatRate = (perSecond: number): string => `${hundredths.format(perSecond)}/s`;

/** 471,010 below a million, and 2.685B, 12.35M from there: a graph's legend, where room is short. */
export const formatShort = (value: number): string =>
  Math.abs(value) < 1e6 ? whole.format(value) : short.format(value);

/** 2.7B, 58K: a graph's scale, where a whole number won't fit. */
export const formatCompact = (value: number): string => compact.format(value);

const IN_FULL = {
  damage: formatDamage,
  seconds: formatSeconds,
  killed: (died: number, of = 0) => `${whole.format(died)} of ${whole.format(of)} killed`,
};

/** A headline metric's value in full, as the results band shows it: "6,204,115", "1.42 s", "6 of 18 killed", or a dash. */
export const formatMetric = ({
  unit,
  value,
  of,
}: {
  readonly unit: keyof typeof IN_FULL;
  readonly value?: number | undefined;
  readonly of?: number | undefined;
}): string => (value === undefined ? '—' : IN_FULL[unit](value, of));
