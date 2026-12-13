import { z } from 'zod';

import { comboInputSchema, stanceSchema } from '@abacus/data/schema/stance';
import type { Stance } from '@abacus/data/schema/stance';

import { luaModule } from '../lua';
import { wikiPage } from '../modules';
import { merged } from '../overrides';
import type { Note, Notes } from '../read';
import { notesFor, tablesIn } from '../read';

import type { MappedStance } from './stance';
import { stancelessOf } from './stance';

type Fields = Readonly<Record<string, unknown>>;

/** A hand correction to some combos of a stance, with the reason it is right. */
const stanceOverrideSchema = z.strictObject({
  /** Its id. */
  stance: z.string().min(1),
  reason: z.string().min(1),
  /** The combos it corrects, by input. */
  combos: z.array(comboInputSchema).min(1),
  /**
   * Laid over each combo's swings in order: an object merges, a list or value replaces, `null`
   * removes, and one past the last swing is added.
   */
  swings: z.array(z.record(z.string(), z.unknown())).min(1),
});

export const stanceOverridesFileSchema = z.strictObject({
  overrides: z.array(stanceOverrideSchema),
});

export type StanceOverride = z.infer<typeof stanceOverrideSchema>;

const swungOver = (swings: readonly Fields[], changes: readonly Fields[]) => [
  ...swings.map((swing, index) => merged(swing, changes[index])),
  ...changes.slice(swings.length),
];

/** A stance with its overrides, and a note for a combo one names that it lacks. */
const patchedOf = (stance: MappedStance, overrides: readonly StanceOverride[], notes: Notes) =>
  overrides
    .filter((override) => override.stance === stance.id)
    .reduce<MappedStance>((fields, override) => {
      const inputs = fields.combos.map(({ input }) => input);
      const stale = override.combos.filter((input) => !inputs.includes(input));
      if (stale.length > 0) notes.add('override', stale);
      return {
        ...fields,
        combos: fields.combos.map((combo) =>
          override.combos.includes(combo.input)
            ? { ...combo, swings: swungOver(combo.swings, override.swings) }
            : combo,
        ),
      };
    }, stance);

/** The schema's stance, or none, with its problems among the notes. */
const checked = (fields: Fields, notes: Notes): Stance[] => {
  const parsed = stanceSchema.safeParse(fields);
  for (const { path, message } of parsed.error?.issues ?? []) {
    notes.add(`schema.${path.join('.')}`, message);
  }
  return parsed.success ? [parsed.data] : [];
};

export type StanceImport = {
  /** Module:Stances/data's raw Lua. */
  readonly source: string;
  readonly overrides: readonly StanceOverride[];
  readonly gameVersion: string;
};

/**
 * Every class's combos without a stance (ABA-332): each `StancelessStance` entry of the wiki's
 * Module:Stances/data mapped, its overrides applied, and checked by the schema. One that fails it
 * is left out, its problems among the notes, which are by the stance's name.
 */
export const importStances = ({ source, overrides, gameVersion }: StanceImport) => {
  const notes: Note[] = [];
  const stances = tablesIn(luaModule(source))
    .filter(([, entry]) => entry['StancelessStance'] === true)
    .flatMap(([name, entry]) => {
      const own = notesFor(`${name} (no stance)`, notes);
      const mapped = stancelessOf([name, entry], { notes: own, gameVersion });
      return checked(patchedOf(mapped, overrides, own), own);
    });
  return { stances, notes };
};

/** `library/stances/stanceless.json`: every stance the import maps with no note, in the wiki's order. */
export const stancelessFile = (options: StanceImport) => {
  const { stances, notes } = importStances(options);
  const noted = new Set(notes.map(({ weapon }) => weapon));
  return {
    file: {
      schemaVersion: 1,
      gameVersion: options.gameVersion,
      source: `https://wiki.warframe.com/w/${wikiPage('stances')}`,
      items: stances.filter(({ name }) => !noted.has(name)),
    },
    notes,
  };
};
