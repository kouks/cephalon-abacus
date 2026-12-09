import type { ConditionalRowProps } from './ConditionalRow';

/** A row of one stack is a switch; of more, a stepper. Both name the row for screen readers. */
export const useConditionalRow = (props: ConditionalRowProps) => {
  const { name, trigger, stacks, maxStacks, onChange } = props;
  return {
    isToggle: maxStacks === 1,
    toggle: {
      isLabelHidden: true,
      label: `${name}, ${trigger}: on at the start`,
      isSelected: stacks > 0,
      onChange: (isOn: boolean) => {
        onChange(isOn ? 1 : 0);
      },
    },
    stepper: {
      label: `${name}, ${trigger}: starting stacks`,
      isLabelHidden: true,
      value: stacks,
      maxValue: maxStacks,
      onChange,
    },
  };
};
