import {
  CHOSEN_ELEMENTS,
  choosesElement,
  ELEMENT_OPTIONS,
  givesOf,
  scalesWithStrength,
} from '../buffs';
import type { BuffChipProps } from './BuffChip';

/** The element's Select, where its caster picks one: Resupply's. */
const elementOf = ({ module, element, onElementChange }: BuffChipProps) =>
  choosesElement(module)
    ? {
        label: 'Element',
        options: ELEMENT_OPTIONS,
        value: element ?? null,
        placeholder: 'Pick one',
        onChange: (id: string) => {
          const picked = CHOSEN_ELEMENTS.find((each) => each === id);
          if (picked !== undefined) onElementChange(picked);
        },
      }
    : undefined;

/**
 * What it gives at the strength it is at, of the element picked, and that strength's field where it
 * scales, and the element's where its caster picks one.
 */
export const useBuffChip = (props: BuffChipProps) => {
  const { module, abilityStrength, playerStrength, onStrengthChange } = props;
  const strength = abilityStrength ?? playerStrength;
  const element = elementOf(props);
  const scales = scalesWithStrength(module);
  return {
    gives: givesOf(module, strength, { element: props.element, tags: props.tags }),
    element,
    hasControls:
      scales || element !== undefined || props.stacks !== undefined || props.reload !== undefined,
    removeLabel: `Remove ${module.name}`,
    strength: scales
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
