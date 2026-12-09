import { givesOf, scalesWithStrength } from '../buffs';
import type { BuffChipProps } from './BuffChip';

/** What it gives at the strength it is at, and that strength's field where it scales. */
export const useBuffChip = (props: BuffChipProps) => {
  const { module, abilityStrength, playerStrength, onStrengthChange } = props;
  const strength = abilityStrength ?? playerStrength;
  return {
    gives: givesOf(module, strength),
    removeLabel: `Remove ${module.name}`,
    strength: scalesWithStrength(module)
      ? {
          label: "Caster's strength",
          unit: 'percent' as const,
          value: strength,
          minValue: 0.01,
          step: 0.01,
          // A cleared field is NaN: back to the player's.
          onChange: (value: number) => {
            onStrengthChange(Number.isNaN(value) ? undefined : value);
          },
        }
      : undefined,
  };
};
