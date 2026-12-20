import type { When } from './conditions';
import { CONDITIONS, REASONS } from './conditions';
import { refillOf } from './refills';
import { statEffects } from './rules';
import { type Stacking, stacksOf, underWhen } from './underWhen';

type Fields = Readonly<Record<string, unknown>>;

/** A sentence of an evolution's that the library has no rule for, and why. */
export type LeftOut = { readonly text: string; readonly reason: string };

/** What an evolution's lines say: their effects, its refills, and the sentences left out. */
export type Read = {
  readonly effects: readonly Fields[];
  readonly refills: readonly Fields[];
  readonly leftOut: readonly LeftOut[];
};

const STACKS = /[.,]\s*stacks (?:up to )?(\d+)(?:x| times)\.?/i;
const RESETS = /, resets on reload\.?/i;
/** Dread's: whether a shot misses is not the build's to say, so its stacks stay. */
const MISSED = /\s*Resets on missed shot\.?/;
/** Dread's "Hits increase …, stacks up to 5x": a stack each hit, while its condition holds. */
const HITS = /^Hits (?=increase)/;
const CHANCE = /^(\d+(?:\.\d+)?)% chance (?:for|to) (.+)$/i;
const TIMED = /^(?:Gain )?(.*?)(?: for (\d+(?:\.\d+)?)(?:s| seconds))?\.?$/;
/** Where a line's sentences part: "+3 Punch Through, +40% Accuracy", "… and Fire Rate by +10%". */
const SENTENCES = /\.\s+|, (?=[+-]?\d|x\d)| and (?=[+-]\d|[A-Z][\w ]* by [+-]\d)/;

const read = (found: Partial<Read>): Read => ({ effects: [], refills: [], leftOut: [], ...found });
const joined = (reads: readonly Read[]): Read => ({
  effects: reads.flatMap(({ effects }) => effects),
  refills: reads.flatMap(({ refills }) => refills),
  leftOut: reads.flatMap(({ leftOut }) => leftOut),
});
const leftOut = (text: string, reason: string) => read({ leftOut: [{ text, reason }] });

const reasonOf = (text: string) => REASONS.find(([words]) => words.test(text))?.[1] ?? 'no rule';

type Found = {
  readonly found: readonly Fields[];
  readonly when: When;
  readonly stacks: Fields;
};

/** Why a sentence has no effects: no rule reads it, or nothing triggers its seconds or stacks. */
const reasonOut = (sentence: string, { found, when, stacks }: Found) => {
  if (found.length === 0) return reasonOf(sentence);
  return when.trigger === undefined && Object.keys(stacks).length > 0
    ? 'no trigger for its seconds or stacks'
    : undefined;
};

const sentenceOf = (sentence: string, when: When, stacking: Stacking): Read => {
  const [, chance, rest = sentence] = CHANCE.exec(sentence) ?? [];
  const [, body = '', seconds] = TIMED.exec(rest) ?? [];
  const refill = refillOf(body, when, chance);
  if (refill !== undefined) return read({ refills: [refill] });
  const found = statEffects(body);
  const stacks = stacksOf(stacking, seconds, chance);
  const reason = reasonOut(sentence, { found, when, stacks });
  return reason === undefined
    ? read({ effects: found.map((effect) => underWhen(effect, when, stacks)) })
    : leftOut(sentence, reason);
};

/** A line Dread's way, "Hits increase …": on each hit, while the line's condition holds as well. */
const onHits = (line: string, when: When) => {
  if (!HITS.test(line)) return { line, when };
  const held = [...(when.trigger === undefined ? [] : [when.trigger]), ...(when.requires ?? [])];
  return { line: line.replace(HITS, ''), when: { trigger: 'onHit', requires: held } };
};

const lineOf = (text: string, condition: When | string): Read => {
  if (typeof condition === 'string') return leftOut(text, `no trigger for "${condition}"`);
  const { line, when } = onHits(text, condition);
  const max = STACKS.exec(line)?.[1];
  const stacking = {
    ...(max === undefined ? {} : { max: Number(max) }),
    resets: RESETS.test(line),
  };
  const rest = line.replace(STACKS, '').replace(RESETS, '').replace(MISSED, '').trim();
  const sentences = statEffects(rest).length > 0 ? [rest] : rest.split(SENTENCES);
  return joined(sentences.map((sentence) => sentenceOf(sentence.trim(), when, stacking)));
};

/** "On Kill: …", or Galvanic Reload's "On hitting a target affected by …, 40% chance to …". */
const HEADERS = [/^([^:]+):\s*(.*)$/, /^(On hitting a target [^,]+),\s*(.*)$/];

/** A line's condition, in its words, and the rest of it. */
const headerOf = (line: string) => {
  const [, words, rest = line] = HEADERS.map((header) => header.exec(line)).find(Boolean) ?? [];
  return { words, rest };
};

/**
 * An evolution's lines (ABA-484): those before a condition ("On Kill:") always apply, and the rest
 * apply as the last condition before them says, on its line or alone above them. A condition with
 * no rule leaves its lines out.
 */
export const readLines = (lines: readonly string[]): Read => {
  const reads: Read[] = [];
  let condition: When | string = {};
  for (const line of lines) {
    const { words, rest } = headerOf(line);
    if (words !== undefined) condition = CONDITIONS[words.toLowerCase()] ?? words;
    if (rest !== '') reads.push(lineOf(rest, condition));
  }
  return joined(reads);
};

/** An evolution's effects, as `readLines` reads them. */
export const effectsOf = (lines: readonly string[]): readonly Fields[] => readLines(lines).effects;

/** Its refills, where it has any. */
export const refillsOf = (lines: readonly string[]): { readonly refills?: readonly Fields[] } => {
  const { refills } = readLines(lines);
  return refills.length === 0 ? {} : { refills };
};
