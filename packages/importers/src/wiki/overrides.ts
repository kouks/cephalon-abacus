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
export const merged = (fields: Fields, changes: Fields = {}): Fields =>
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

/** A weapon's attacks and its Incarnon form's, which an override names alike. */
export const formAttacksOf = (weapon: Fields): readonly Fields[] => {
  const incarnon = weapon['incarnon'];
  const attacks = isFields(incarnon) ? incarnon['attacks'] : undefined;
  return Array.isArray(attacks) ? attacks.filter(isFields) : [];
};

/** The attack ids an override names that the weapon doesn't have: a stale override. */
export const staleAttacks = (weapon: Mapped, override: Override): readonly string[] => {
  const ids = [...weapon.attacks, ...formAttacksOf(weapon)].map(idOf);
  const named = [
    ...Object.keys(override.attacks ?? {}),
    ...(override.omitAttacks ?? []),
    ...(override.addAttacks ?? []).map(({ after }) => after),
  ];
  return named.filter((id) => !ids.includes(id));
};

/** A list of attacks with an override's attack changes: those it leaves out, changes and adds. */
const patchedAttacks = (list: readonly Fields[], override: Override): readonly Fields[] => {
  const { attacks = {}, omitAttacks = [], addAttacks = [] } = override;
  return list
    .filter((attack) => !omitAttacks.includes(idOf(attack)))
    .flatMap((attack) => [
      merged(withoutLinks(attack, omitAttacks), attacks[idOf(attack)] ?? {}),
      ...addAttacks.filter(({ after }) => after === idOf(attack)).map((added) => added.attack),
    ]);
};

/** The weapon with an override applied: its fields first, then each attack's, its form's too. */
export const applyOverride = (weapon: Mapped, override: Override): Mapped => {
  const fields = merged(weapon, override.fields);
  const incarnon = fields['incarnon'];
  const form = isFields(incarnon)
    ? { incarnon: { ...incarnon, attacks: patchedAttacks(formAttacksOf(fields), override) } }
    : {};
  return { ...fields, ...form, attacks: patchedAttacks(weapon.attacks, override) };
};
