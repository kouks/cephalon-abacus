import type { ConditionalRowProps } from './ConditionalRow';

/** A row of one stack is a switch; of more, a stepper. Both name the row for screen readers. */
export const useConditionalRow = (props: ConditionalRowProps) => {
  const { name, trigger, stacks, maxStacks, onChange } = props;
  const isToggle = maxStacks === 1;
  return {
    isToggle,
    /** Under a stepper: what its stacks count. Its name says it too, so screen readers skip it. */
    noun: isToggle || props.setBy !== undefined ? undefined : props.noun,
    toggle: {
      isLabelHidden: true,
      label: `${name}, ${trigger}: on at the start`,
      isSelected: stacks > 0,
      onChange: (isOn: boolean) => {
        onChange(isOn ? 1 : 0);
      },
    },
    stepper: {
      label: `${name}, ${trigger}: ${props.noun ?? 'starting stacks'}`,
      isLabelHidden: true,
      value: stacks,
      maxValue: maxStacks,
      onChange,
    },
  };
};
