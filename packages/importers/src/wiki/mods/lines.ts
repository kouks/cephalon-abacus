import type { Notes } from '../read';
import { field } from '../read';

import type { Bare } from './stats';
import { isIgnored, statOf } from './stats';
import { LOCKS, TRIGGERS } from './vocabulary';

/** An effect as the schema has it: a stat sentence and its condition. */
export type Effect = Bare & { readonly condition?: object };

/** What a mod's description says: its effects, and the stats it locks. */
export type Read = { readonly effects: readonly Effect[]; readonly locks: readonly string[] };

type Context = { readonly trigger: string | undefined; readonly stacks: number | undefined };

/**
 * When a sentence applies (BIBLE §13): on its header's trigger, or while aiming, for its seconds, up
 * to its stacks. Stacks run out one at a time, the timer starting again after each, as the
 * Galvanized pages say; one with no stacks is one stack.
 */
const conditionOf = (context: Context, aiming: boolean, duration: number | undefined) => {
  const { trigger, stacks } = context;
  const on = trigger ?? (aiming ? 'whileAiming' : undefined);
  if (on === undefined) return undefined;
  return {
    trigger: on,
    ...(trigger !== undefined && aiming ? { requires: ['whileAiming'] } : {}),
    target: 'self',
    ...stacksOf(stacks, duration),
  };
};

const stacksOf = (stacks: number | undefined, duration: number | undefined) => {
  if (duration === undefined && stacks === undefined) return {};
  const decay = stacks === undefined ? 'one' : 'stepped';
  return { stacks: { max: stacks ?? 1, perTrigger: 1, decay, ...field('duration', duration) } };
};

const QUALIFIED = /^(.*?)( when Aiming)?(?: for ([\d.]+)s)?$/;

/** A stat sentence's effect and condition, or undefined where it has no rule. */
const statSentenceOf = (sentence: string, context: Context): Effect | undefined => {
  const [, body = '', aiming, seconds] = QUALIFIED.exec(sentence) ?? [];
  const stat = statOf(body);
  const duration = seconds === undefined ? undefined : Number(seconds);
  const condition = conditionOf(context, aiming !== undefined, duration);
  if (stat === undefined || (condition === undefined && duration !== undefined)) return undefined;
  return condition === undefined ? stat : { ...stat, condition };
};

/** One sentence's effect, the stat it locks, or a note that it has no rule. */
const sentenceOf = (
  sentence: string,
  context: Context,
  notes: Notes,
): Effect | string | undefined => {
  const lock = LOCKS[sentence];
  if (lock !== undefined) return lock;
  if (isIgnored(sentence)) return undefined;
  const effect = statSentenceOf(sentence, context);
  if (effect === undefined) notes.add('Description', sentence);
  return effect;
};

const STACKS = /\. Stacks up to (\d+)x\.?$/;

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

/** `On Kill:` and the like: the trigger of the lines under it, or null where it has no rule. */
const headerOf = (line: string): string | null | undefined => {
  const event = /^On (.+):$/.exec(line)?.[1];
  return event === undefined ? undefined : (TRIGGERS[event] ?? null);
};

/** A line's effects, and the stats it locks. */
const readLine = (line: string, trigger: string | undefined, notes: Notes): Read => {
  const { sentences, stacks } = sentencesOf(line);
  const read = sentences.map((sentence) => sentenceOf(sentence, { trigger, stacks }, notes));
  return {
    effects: read.filter((each) => typeof each === 'object'),
    locks: read.filter((each) => typeof each === 'string'),
  };
};

/** A mod's description, line by line (ABA-159): a line under a header with no rule is left out. */
export const readDescription = (description: string, notes: Notes): Read => {
  const lines: Read[] = [];
  let trigger: string | null | undefined;
  for (const line of description.split(/\r?\n/).map((each) => each.trim())) {
    const header = headerOf(line);
    if (header !== undefined) trigger = header;
    if (header === null) notes.add('Description', line);
    if (header === undefined && trigger !== null) lines.push(readLine(line, trigger, notes));
  }
  return {
    effects: lines.flatMap(({ effects }) => effects),
    locks: lines.flatMap(({ locks }) => locks),
  };
};
