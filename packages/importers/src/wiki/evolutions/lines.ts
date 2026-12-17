import type { When } from './conditions';
import { CONDITIONS, REASONS } from './conditions';
import { statEffects } from './rules';

type Fields = Readonly<Record<string, unknown>>;

/** A sentence of an evolution's that the library has no rule for, and why. */
export type LeftOut = { readonly text: string; readonly reason: string };

/** What an evolution's lines say: their effects, and the sentences left out. */
export type Read = { readonly effects: readonly Fields[]; readonly leftOut: readonly LeftOut[] };

/** What a line says of all its sentences: how many stacks, and whether a reload resets them. */
type Stacking = { readonly max?: number; readonly resets: boolean };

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

const read = (effects: readonly Fields[], leftOut: readonly LeftOut[] = []): Read => ({
  effects,
  leftOut,
});
const joined = (reads: readonly Read[]) =>
  read(
    reads.flatMap(({ effects }) => effects),
    reads.flatMap(({ leftOut }) => leftOut),
  );
const leftOut = (text: string, reason: string) => read([], [{ text, reason }]);

const reasonOf = (text: string) => REASONS.find(([words]) => words.test(text))?.[1] ?? 'no rule';

const stacksOf = ({ max, resets }: Stacking, seconds?: string, chance?: string) => {
  const timed = {
    ...(seconds === undefined ? {} : { duration: Number(seconds) }),
    ...(chance === undefined ? {} : { chance: Number(chance) / 100 }),
    ...(resets ? { resetOn: 'onReload' } : {}),
  };
  if (max === undefined && Object.keys(timed).length === 0) return {};
  return { max: max ?? 1, perTrigger: 1, decay: 'stepped', ...timed };
};

/** A value once the player's stat is past its line, as Violet's shard is past 500 max energy. */
const stepped = (value: unknown, { variable, past }: NonNullable<When['over']>): Fields => {
  if (typeof value !== 'number') throw new Error(`No step of a scaled value (${variable})`);
  return { value, times: [variable], over: past, per: 1, max: value };
};

/**
 * An effect under its line's condition: when it is met, for its seconds, up to its stacks, each
 * of which counts it once more (BIBLE §13), as a mod's do.
 */
const underWhen = (effect: Fields, when: When, stacks: Fields): Fields => {
  const { trigger, requires, over } = when;
  if (over !== undefined) return { ...effect, value: stepped(effect['value'], over) };
  if (trigger === undefined) return effect;
  return {
    ...effect,
    condition: {
      trigger,
      ...(requires === undefined ? {} : { requires }),
      target: 'self',
      ...(Object.keys(stacks).length === 0 ? {} : { stacks }),
    },
  };
};

const sentenceOf = (sentence: string, when: When, stacking: Stacking): Read => {
  const [, chance, rest = sentence] = CHANCE.exec(sentence) ?? [];
  const [, body = '', seconds] = TIMED.exec(rest) ?? [];
  const found = statEffects(body);
  if (found.length === 0) return leftOut(sentence, reasonOf(sentence));
  const stacks = stacksOf(stacking, seconds, chance);
  if (when.trigger === undefined && Object.keys(stacks).length > 0) {
    return leftOut(sentence, 'no trigger for its seconds or stacks');
  }
  return read(found.map((effect) => underWhen(effect, when, stacks)));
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

const HEADER = /^([^:]+):\s*(.*)$/;

/**
 * An evolution's lines (ABA-484): those before a condition ("On Kill:") always apply, and the rest
 * apply as the last condition before them says, on its line or alone above them. A condition with
 * no rule leaves its lines out.
 */
export const readLines = (lines: readonly string[]): Read => {
  const reads: Read[] = [];
  let condition: When | string = {};
  for (const line of lines) {
    const [, words, rest = line] = HEADER.exec(line) ?? [];
    if (words !== undefined) condition = CONDITIONS[words.toLowerCase()] ?? words;
    if (rest !== '') reads.push(lineOf(rest, condition));
  }
  return joined(reads);
};

/** An evolution's effects, as `readLines` reads them. */
export const effectsOf = (lines: readonly string[]): readonly Fields[] => readLines(lines).effects;
