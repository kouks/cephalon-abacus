import { useId, useState } from 'react';

import { chargeWords, chosenIn, numeral, withChoice } from '../incarnon';
import type { EvolutionPickerProps } from './EvolutionPicker';

/** Whether it is open, how the form charges, and each tier's choices and what the chosen one does. */
export const useEvolutionPicker = (props: EvolutionPickerProps) => {
  const { evolutions, onEvolutionsChange } = props;
  const { incarnon } = props.weapon;
  const [isOpen, setOpen] = useState(false);
  const tiers = incarnon?.evolutions ?? [];
  const chosen = tiers.flatMap((tier) => chosenIn(evolutions, tier)?.name ?? []);
  return {
    headingId: useId(),
    isOpen,
    toggle: {
      icon: isOpen ? 'chevronDown' : 'chevronRight',
      label: isOpen ? 'Hide Incarnon' : 'Show Incarnon',
      isExpanded: isOpen,
      onPress: () => setOpen(!isOpen),
    } as const,
    summary: chosen.length > 0 ? chosen.join(', ') : 'No evolutions chosen',
    charge: incarnon === undefined ? undefined : chargeWords(incarnon.charge),
    tiers: tiers.map((tier) => {
      const choice = chosenIn(evolutions, tier);
      return {
        key: tier.tier,
        numeral: numeral(tier.tier),
        does: choice?.description?.join(' · ') ?? 'None chosen',
        control: {
          label: `Evolution ${numeral(tier.tier)}`,
          options: tier.choices.map(({ id, name }) => ({ id, label: name })),
          value: choice?.id,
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
