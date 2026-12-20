import type { When } from './conditions';

type Fields = Readonly<Record<string, unknown>>;

/** What a line says of all its sentences: how many stacks, and whether a reload resets them. */
export type Stacking = { readonly max?: number; readonly resets: boolean };

/** The stacks a sentence gives: for its seconds, as likely as its chance, up to its line's most. */
export const stacksOf = ({ max, resets }: Stacking, seconds?: string, chance?: string) => {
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
export const underWhen = (effect: Fields, when: When, stacks: Fields): Fields => {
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
