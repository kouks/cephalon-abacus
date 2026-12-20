type Fields = Readonly<Record<string, unknown>>;

const isBase = ({ bucket }: Fields) => bucket === 'base.damage';

const withoutBase = (effects: readonly Fields[]) => effects.filter((effect) => !isBase(effect));

/**
 * What an evolution's page says of it in its notes or its known bugs, where its line reads otherwise,
 * by its id.
 */
const NOTES: Readonly<Record<string, (effects: readonly Fields[]) => readonly Fields[]>> = {
  // "Bonus base damage does not function" (ABA-481).
  'obex-armored-finisher': () => [],
  // "Bonus base damage is not applied to the melee or the spectral rapiers" (ABA-482).
  'destreza-weighted-impetus': withoutBase,
  'destreza-piercing-stature': withoutBase,
  // Its daggers take none of Evolution II's base damage, but for this one's +80 on a shield break.
  'ceramic-dagger-breachers-opportunity': (effects) =>
    effects.map((effect) =>
      isBase(effect) && effect['condition'] !== undefined
        ? { ...effect, filter: { attackTags: ['melee', 'universalDamage'] } }
        : effect,
    ),
  // It "affects only one of the two spectral daggers", so half of it on both, and no explosion.
  'ceramic-dagger-red-right-hand': (effects) =>
    effects.flatMap((effect) => [
      { ...effect, filter: { exceptTags: ['formShot'] } },
      { ...effect, value: Number(effect['value']) / 2, filter: { attackTags: ['projectile'] } },
    ]),
};

/** An evolution's effects as its page's notes have them. */
export const asNoted = (id: string, effects: readonly Fields[]): readonly Fields[] =>
  NOTES[id]?.(effects) ?? effects;
