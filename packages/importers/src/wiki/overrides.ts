import { z } from 'zod';

/** Fields to set, by name: an object merges into the one there, and `null` removes a field. */
const fieldsSchema = z.record(z.string(), z.unknown());

/**
 * A hand correction to what the wiki gives, with the reason it is right (CLAUDE.md: importers never
 * guess): weapon fields, an attack's fields by its imported id, attacks to leave out or to add.
 */
const overrideSchema = z.strictObject({
  weapon: z.string().min(1),
  reason: z.string().min(1),
  fields: fieldsSchema.optional(),
  attacks: z.record(z.string(), fieldsSchema).optional(),
  omitAttacks: z.array(z.string()).optional(),
  /** Attacks the wiki doesn't have, each after the one it names (Exalted Umbra Blade's waves). */
  addAttacks: z.array(z.strictObject({ after: z.string(), attack: fieldsSchema })).optional(),
});

export const overridesFileSchema = z.strictObject({ overrides: z.array(overrideSchema) });

export type Override = z.infer<typeof overrideSchema>;

type Fields = Readonly<Record<string, unknown>>;
export type Mapped = Fields & { readonly attacks: readonly Fields[] };

const idOf = (attack: Fields): string => String(attack['id']);

const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Changes laid over fields: objects merge, lists and values replace, and `null` removes. */
const merged = (fields: Fields, changes: Fields = {}): Fields =>
  Object.fromEntries(
    Object.entries({ ...fields, ...changes })
      .filter(([, value]) => value !== null)
      .map(([key, value]) => {
        const was = fields[key];
        return [
          key,
          isFields(was) && isFields(value) && value !== was ? merged(was, value) : value,
        ];
      }),
  );

/** An attack no longer setting off those left out. */
const withoutLinks = (attack: Fields, omitted: readonly string[]): Fields => {
  const links = attack['linkedAttacks'];
  if (!Array.isArray(links)) return attack;
  const kept = links.filter((id) => !omitted.includes(String(id)));
  return { ...attack, linkedAttacks: kept.length === 0 ? null : kept };
};

/** The attack ids an override names that the weapon doesn't have: a stale override. */
export const staleAttacks = ({ attacks }: Mapped, override: Override): readonly string[] => {
  const ids = attacks.map(idOf);
  const named = [
    ...Object.keys(override.attacks ?? {}),
    ...(override.omitAttacks ?? []),
    ...(override.addAttacks ?? []).map(({ after }) => after),
  ];
  return named.filter((id) => !ids.includes(id));
};

/** The weapon with an override applied: its fields first, then each attack's. */
export const applyOverride = (weapon: Mapped, override: Override): Mapped => {
  const { attacks = {}, omitAttacks = [], addAttacks = [] } = override;
  return {
    ...merged(weapon, override.fields),
    attacks: weapon.attacks
      .filter((attack) => !omitAttacks.includes(idOf(attack)))
      .flatMap((attack) => [
        merged(withoutLinks(attack, omitAttacks), attacks[idOf(attack)] ?? {}),
        ...addAttacks.filter(({ after }) => after === idOf(attack)).map((added) => added.attack),
      ]),
  };
};
