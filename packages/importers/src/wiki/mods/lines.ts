import type { Notes } from '../read';

import type { Context, Decay, Qualifiers } from './conditions';
import { MOD_DECAY, conditionOf, headerOf, qualifiersOf } from './conditions';
import type { Bare } from './stats';
import { isIgnored, statOf } from './stats';
import { LOCKS } from './vocabulary';

/** An effect as the schema has it: a stat, its condition and what it reaches. */
export type Effect = Bare & { readonly condition?: object; readonly filter?: object };

/** What a description says: its effects, the stats it locks, and the slots its targets name. */
export type Read = {
  readonly effects: readonly Effect[];
  readonly locks: readonly string[];
  readonly slots: readonly string[];
};

const filterOf = ({ target }: Qualifiers) =>
  target === undefined
    ? {}
    : {
        filter: {
          attackTags: target.attackTags,
          ...(target.exceptTags === undefined ? {} : { exceptTags: target.exceptTags }),
        },
      };

/** The effect again, on heavy attacks alone: True Steel's "(x2 for Heavy Attacks)" (its page). */
const onHeavy = (effect: Effect): Effect => ({ ...effect, filter: { attackTags: ['heavy'] } });

/** A sentence's effects, two where it joins stats with "and", or undefined where one has no rule. */
const effectsOf = (sentence: string, context: Context): readonly Effect[] | undefined => {
  const qualifiers = qualifiersOf(sentence);
  const stats = qualifiers.body.split(/ and (?=[+-]\d)/).map(statOf);
  const condition = conditionOf(context, qualifiers);
  const untimed = condition === undefined && qualifiers.duration !== undefined;
  if (untimed || stats.some((stat) => stat === undefined)) return undefined;
  const effects = stats.flatMap((stat) =>
    stat === undefined
      ? []
      : [{ ...stat, ...(condition === undefined ? {} : { condition }), ...filterOf(qualifiers) }],
  );
  return qualifiers.heavyTwice ? [...effects, ...effects.map(onHeavy)] : effects;
};

/** One sentence's read, or a note that it has no rule. */
const sentenceOf = (sentence: string, context: Context, notes: Notes): Read => {
  const lock = LOCKS[sentence];
  if (lock !== undefined) return { effects: [], locks: [lock], slots: [] };
  if (isIgnored(sentence)) return { effects: [], locks: [], slots: [] };
  const effects = effectsOf(sentence, context);
  if (effects === undefined) notes.add('Description', sentence);
  const slots = qualifiersOf(sentence).target?.slots ?? [];
  return { effects: effects ?? [], locks: [], slots: effects === undefined ? [] : slots };
};

const STACKS = /\. Stacks up to (\d+)(?:x| times)\.?$/;

/** A line's sentences, after the stacks its last one gives the rest. */
const sentencesOf = (line: string) => {
  const stacks = STACKS.exec(line)?.[1];
  const sentences = line
    .replace(STACKS, '')
    .split(/\.\s+(?=[A-Z])/)
    .map((sentence) => sentence.trim().replace(/\.$/, ''))
    .filter((sentence) => sentence !== '');
  return { sentences, stacks: stacks === undefined ? undefined : Number(stacks) };
};

const joined = (reads: readonly Read[]): Read => ({
  effects: reads.flatMap(({ effects }) => effects),
  locks: reads.flatMap(({ locks }) => locks),
  slots: [...new Set(reads.flatMap(({ slots }) => slots))],
});

/** A line's effects, under its header's trigger. */
const readLine = (line: string, trigger: string | undefined, context: ReadContext): Read => {
  const { sentences, stacks } = sentencesOf(line);
  const { notes, decay } = context;
  return joined(
    sentences.map((sentence) => sentenceOf(sentence, { trigger, stacks, decay }, notes)),
  );
};

type ReadContext = { readonly notes: Notes; readonly decay: Decay };

/**
 * A mod's or arcane's description, line by line (ABA-159, ABA-160). A header's trigger holds for
 * the lines after it, and a line under a header with no rule is left out.
 */
export const readDescription = (
  description: string,
  notes: Notes,
  decay: Decay = MOD_DECAY,
): Read => {
  const reads: Read[] = [];
  let trigger: string | null | undefined;
  for (const line of description.split(/\r?\n/).map((each) => each.trim())) {
    const header = headerOf(line);
    if (header?.trigger === null) notes.add('Description', line);
    const { trigger: next, rest } = header ?? { trigger, rest: line };
    trigger = next;
    if (trigger !== null && rest !== '') reads.push(readLine(rest, trigger, { notes, decay }));
  }
  return joined(reads);
};
