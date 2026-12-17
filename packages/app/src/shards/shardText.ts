import type { Module } from '@abacus/data/schema/module';

/** What a shard's card says: its bonus's value, where it has one, the bonus, and what more it says. */
export type ShardText = {
  readonly value?: string;
  readonly bonus: string;
  readonly more: readonly string[];
};

const VALUE = /^([+-]\d+(?:\.\d+)?%?) (.+)$/;

/**
 * "+37.5%" and "Melee Critical Damage" from its first line, the whole line where it has no value, and
 * its other lines; "No weapon bonus" for a bonus that reaches no weapon, which its name says (ABA-230).
 */
export const shardTextOf = ({ description = [], name, effects }: Module): ShardText => {
  if (effects.length === 0) return { bonus: 'No weapon bonus', more: [] };
  const [line = name, ...more] = description;
  const [, value, bonus] = VALUE.exec(line) ?? [];
  return value === undefined || bonus === undefined
    ? { bonus: line, more }
    : { value, bonus, more };
};
