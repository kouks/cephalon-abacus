import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';

import { formatStat } from '@/format/numbers';

/** A number of a mod's text that an effect may give: "+110%", "-20%", "x1.33", "+3". */
const NUMBER = /([+-]|x)(\d+(?:\.\d+)?)(%?)/g;

type Shown = { readonly sign: string; readonly digits: string; readonly isPercent: boolean };

/** The share of its max-rank values a module has at a rank, as the engine counts it (BIBLE §13). */
const shareAt = ({ rank }: Module, at: number) => {
  if (rank === undefined) return 1;
  return rank.perRank === 'linear' ? (at + 1) / (rank.max + 1) : (rank.perRank[at] ?? 1);
};

/** The share of its max-rank value one of a module's effects has at a rank. */
export const effectShareAt = (mod: Module, effect: Effect, at: number) =>
  effect.perRank?.[at] ?? shareAt(mod, at);

/** An effect's value as the text would show it: 1.1 is +110%, 0.33 is x1.33. */
const asShown = ({ value }: Effect, { sign, isPercent }: Shown) => {
  const amount = typeof value === 'object' ? value.value : value;
  if (sign === 'x') return 1 + amount;
  return Math.abs(amount) * (isPercent ? 100 : 1);
};

/** Whether the effect gives the number, to the text's own decimals: 0.7998 gives +80%. */
const gives = (effect: Effect, shown: Shown) => {
  const decimals = shown.digits.split('.')[1]?.length ?? 0;
  return asShown(effect, shown).toFixed(decimals) === Number(shown.digits).toFixed(decimals);
};

/** The number scaled: a multiplier's bonus over 1, so x1.33 at 1.25 is x1.41. */
const scaled = ({ sign, digits }: Shown, factor: number) => {
  const amount = Number(digits);
  if (sign === 'x') return String(Number((1 + (amount - 1) * factor).toFixed(2)));
  return formatStat(amount * factor);
};

/**
 * The mod's text at its rank and with its set's boost (ABA-546): each number one of its effects gives
 * is scaled as that effect is, in the wiki's words; a number none gives stays as the wiki has it.
 */
export const linesAt = (mod: Module, at: number, boost = 1): readonly string[] => {
  const swap = (text: string, ...groups: string[]) => {
    const [sign = '', digits = '', percent = ''] = groups;
    const shown = { sign, digits, isPercent: percent === '%' };
    const effect = mod.effects.find((each) => gives(each, shown));
    const factor = effect === undefined ? 1 : effectShareAt(mod, effect, at) * boost;
    return factor === 1 ? text : `${sign}${scaled(shown, factor)}${percent}`;
  };
  return (mod.description ?? []).map((line) => line.replace(NUMBER, swap));
};

/** "On Kill:", or the start of "On Melee Hit: Gain 42%…". */
const TRIGGER = /^((?:On|While)\b[^:]*):\s*(.*)$/;

/** Each line, what sets the arcane off a line of its own, without its colon. */
export const triggersApart = (lines: readonly string[]) =>
  lines.flatMap((line) => {
    const [, trigger, rest] = TRIGGER.exec(line) ?? [];
    if (trigger === undefined) return [{ text: line, isTrigger: false }];
    const does = rest === undefined || rest === '' ? [] : [{ text: rest, isTrigger: false }];
    return [{ text: trigger, isTrigger: true }, ...does];
  });
