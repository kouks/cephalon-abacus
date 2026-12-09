import { chargeWords, chosenIn, numeral, withChoice } from '../incarnon';
import type { EvolutionPickerProps } from './EvolutionPicker';

/** The form's switch, how it charges, and each tier's choices and what the chosen one does. */
export const useEvolutionPicker = (props: EvolutionPickerProps) => {
  const { weapon, evolutions, isFormUsed, onEvolutionsChange, onFormChange } = props;
  const { incarnon } = weapon;
  return {
    form: {
      label: 'Use form in fight',
      isSelected: incarnon !== undefined && isFormUsed,
      onChange: onFormChange,
      ...(incarnon === undefined && { disabledReason: `${weapon.name} has no Incarnon form` }),
    },
    emptyText: 'Only an Incarnon weapon has a form and evolutions to choose.',
    charge: incarnon === undefined ? undefined : chargeWords(incarnon.charge),
    tiers: (incarnon?.evolutions ?? []).map((tier) => {
      const chosen = chosenIn(evolutions, tier);
      return {
        key: tier.tier,
        numeral: numeral(tier.tier),
        does: chosen?.description?.join(' · ') ?? 'None chosen',
        control: {
          label: `Evolution ${numeral(tier.tier)}`,
          options: tier.choices.map(({ id, name }) => ({ id, label: name })),
          value: chosen?.id,
          onChange: (id: string) => {
            onEvolutionsChange(withChoice(evolutions, tier, id));
          },
          onClear: () => {
            onEvolutionsChange(withChoice(evolutions, tier));
          },
        },
      };
    }),
  };
};
