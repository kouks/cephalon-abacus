import { isDeepStrictEqual } from 'node:util';

import { z } from 'zod';

import type { LuaTable } from './lua';
import { isTable, listAt, stringAt } from './read';

/**
 * A fix to the wiki's own data, in its own words, set before the importer reads it (ABA-252): for
 * what the wiki leaves out or has wrong, with the reason it is right. Each stays only until the
 * wiki has it (`staleCorrections`). A mod's are in `mods.json`, from its own page (ABA-491).
 */
export const correctionSchema = z.strictObject({
  /** The wiki's entry: "Burston Prime", "Heavy Trauma". */
  entry: z.string().min(1),
  /** One of its attacks, by its `AttackName`. Absent: the entry itself. */
  attack: z.string().min(1).optional(),
  /** The wiki's fields and their values: `AttackParentIndex: 2`, or a table (Sonicor's `Falloff`). */
  fields: z.record(
    z.string(),
    z.union([z.string(), z.number(), z.boolean(), z.record(z.string(), z.number())]),
  ),
  reason: z.string().min(1),
});

export const correctionsFileSchema = z.strictObject({ corrections: z.array(correctionSchema) });

export type Correction = z.infer<typeof correctionSchema>;

const isNamed = (name: string) => (attack: LuaTable) => stringAt(attack, 'AttackName') === name;

/** The table a correction sets: its entry, or the entry's attack of that name. */
const targetOf = (entry: LuaTable, { attack }: Correction) =>
  attack === undefined ? entry : listAt(entry, 'Attacks').filter(isTable).find(isNamed(attack));

const withCorrection = (entry: LuaTable, correction: Correction): LuaTable => {
  const { attack, fields } = correction;
  if (attack === undefined) return { ...entry, ...fields };
  const attacks = listAt(entry, 'Attacks').map((each) =>
    isTable(each) && isNamed(attack)(each) ? { ...each, ...fields } : each,
  );
  return { ...entry, Attacks: attacks };
};

/** The wiki's entry, by its key, with the corrections that name it. */
export const corrected = (
  key: string,
  entry: LuaTable,
  corrections: readonly Correction[],
): LuaTable =>
  corrections.filter((correction) => correction.entry === key).reduce(withCorrection, entry);

/** Why each correction can go: it names nothing the wiki has, or the wiki has caught up with it. */
export const staleCorrections = (
  entries: ReadonlyMap<string, LuaTable>,
  corrections: readonly Correction[],
): readonly string[] =>
  corrections.flatMap((correction) => {
    const name = [correction.entry, correction.attack].filter(Boolean).join(', ');
    const entry = entries.get(correction.entry);
    const target = entry === undefined ? undefined : targetOf(entry, correction);
    if (target === undefined) return [`${name}: the wiki has no such entry or attack`];
    const fields = Object.entries(correction.fields);
    const isCaughtUp = fields.every(([field, value]) => isDeepStrictEqual(target[field], value));
    return isCaughtUp ? [`${name}: the wiki has it now`] : [];
  });
