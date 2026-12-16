import { field } from '../read';

import type { Target } from './triggers';
import { TARGETS, TRIGGERS } from './triggers';

/**
 * How stacks run out, by kind. A Galvanized mod's go one at a time, the timer starting again after
 * each (the Galvanized pages); an arcane's renew together with each new one (ABA-160).
 */
export type Decay = { readonly single: 'one' | 'all'; readonly stacked: 'stepped' | 'all' };

export const MOD_DECAY: Decay = { single: 'one', stacked: 'stepped' };
export const ARCANE_DECAY: Decay = { single: 'all', stacked: 'all' };

/** What a line's header and its last sentence say of its sentences. */
export type Context = {
  readonly trigger: string | undefined;
  readonly stacks: number | undefined;
  readonly decay: Decay;
};

/** What a sentence says of itself besides its stat. */
export type Qualifiers = {
  readonly body: string;
  /** What has to hold while it applies, which the scenario says: `whileAiming`. */
  readonly held?: string;
  /** True Steel's "(x2 for Heavy Attacks)": the stat again, on heavy attacks. */
  readonly heavyTwice: boolean;
  readonly duration?: number;
  readonly chance?: number;
  readonly target?: Target;
};

const CHANCE = /^([\d.]+)% chance for (.+)$/;
/**
 * "Gain +30% Status Chance for 10s": a stat, the "Gain" before it read as nothing (ABA-291), as is
 * Ready Steel's "Squad begins the mission with", which holds from the start (ABA-239).
 */
const TIMED = /^(?:Gain |Squad begins the mission with )?(.*?)(?: for ([\d.]+)s)?$/;

/** What the player or the enemy has to be, which the scenario holds: Spectral Serration's invisibility. */
const HELD: readonly (readonly [string, string])[] = [
  [' when Aiming', 'whileAiming'],
  [' while Invisible', 'whileInvisible'],
  [' on Lifted enemies', 'whileLifted'],
  [' to enemies open to Mercy Kills', 'whileOpenToMercy'],
];

const HEAVY_TWICE = ' (x2 for Heavy Attacks)';

const numberOf = (text: string | undefined, scale = 1) =>
  text === undefined ? undefined : Number(text) / scale;

/** What a sentence holds while, and the sentence without it or its "(x2 for Heavy Attacks)". */
const heldOf = (sentence: string) => {
  const [words = '', held] = HELD.find(([phrase]) => sentence.includes(phrase)) ?? [];
  return { bare: sentence.replace(words, '').replace(HEAVY_TWICE, ''), held };
};

/** A sentence's chance, target, what it holds while and seconds, and the stat left. */
export const qualifiersOf = (sentence: string): Qualifiers => {
  const [, chance, rest = sentence] = CHANCE.exec(sentence) ?? [];
  const [phrase = '', target] = TARGETS.find(([words]) => rest.includes(words)) ?? [];
  const { bare, held } = heldOf(rest.replace(phrase, ''));
  const [, body = '', seconds] = TIMED.exec(bare) ?? [];
  return {
    body,
    ...field('held', held),
    heavyTwice: rest.includes(HEAVY_TWICE),
    ...field('duration', numberOf(seconds)),
    ...field('chance', numberOf(chance, 100)),
    ...field('target', target),
  };
};

const stacksOf = (context: Context, { duration, chance }: Qualifiers) => {
  const { stacks, decay } = context;
  if (duration === undefined && stacks === undefined) return {};
  const max = stacks ?? 1;
  const decays = stacks === undefined ? decay.single : decay.stacked;
  const timed = { ...field('duration', duration), ...field('chance', chance) };
  return { stacks: { max, perTrigger: 1, decay: decays, ...timed } };
};

/**
 * When a sentence applies (BIBLE §13): on its header's trigger, or while it holds, for its seconds, up
 * to its stacks, as likely as its chance. Undefined: always.
 */
export const conditionOf = (context: Context, qualifiers: Qualifiers) => {
  const { trigger } = context;
  const { held } = qualifiers;
  const on = trigger ?? held;
  if (on === undefined) return undefined;
  return {
    trigger: on,
    ...(trigger !== undefined && held !== undefined ? { requires: [held] } : {}),
    target: 'self',
    ...stacksOf(context, qualifiers),
  };
};

const STATUS = /^<DT_\w+>(\w+) Status Effect$/;

const triggerOf = (event: string): string | null => {
  const status = STATUS.exec(event)?.[1];
  return status === undefined ? (TRIGGERS[event] ?? null) : `onStatus:${status.toLowerCase()}`;
};

/**
 * `On Kill:`, `While Overshields Active:` and the like, alone or before a sentence on its line: the
 * trigger of the lines under it, or null where it has no rule.
 */
export const headerOf = (
  line: string,
): { readonly trigger: string | null; readonly rest: string } | undefined => {
  const [, event, rest = ''] = /^(?:On|While) ([^:]+):\s*(.*)$/.exec(line) ?? [];
  return event === undefined ? undefined : { trigger: triggerOf(event), rest };
};
