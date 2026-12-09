import type { Weapon } from '@abacus/data/schema/weapon';

type Incarnon = NonNullable<Weapon['incarnon']>;
type Tier = Incarnon['evolutions'][number];

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** A tier as the game numbers it: II. */
export const numeral = (tier: number) => NUMERALS[tier - 1] ?? String(tier);

/** What turns the form on, as the arsenal says it: "30 weak point hits fill it". */
export const chargeWords = (charge: Incarnon['charge']): string => {
  switch (charge.source) {
    case 'weakPointHit':
      return `${String(Math.ceil(charge.max / charge.perHit))} weak point hits fill it`;
    case 'directHit':
      return `${String(Math.ceil(charge.max / charge.perHit))} direct hits fill it`;
    case 'heavyAtCombo':
      return `A heavy attack at ${String(charge.combo)}x combo turns it on for ${String(charge.duration)} s`;
  }
};

/** The choice the build took in a tier, if any. */
export const chosenIn = (evolutions: readonly string[], { choices }: Tier) =>
  choices.find(({ id }) => evolutions.includes(id));

/** The build's evolutions with a tier's choice changed, to another or to none. */
export const withChoice = (evolutions: readonly string[], { choices }: Tier, id?: string) => [
  ...evolutions.filter((chosen) => !choices.some((choice) => choice.id === chosen)),
  ...(id === undefined ? [] : [id]),
];
