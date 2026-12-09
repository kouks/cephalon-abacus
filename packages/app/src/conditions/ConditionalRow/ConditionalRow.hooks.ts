import { defined } from '@/ui/props';

import type { ConditionalRowProps } from './ConditionalRow';

/** A row of one stack is a switch; of more, a stepper. Both name the row for screen readers. */
export const useConditionalRow = (props: ConditionalRowProps) => {
  const { name, trigger, stacks, maxStacks, onChange, disabledReason, description } = props;
  const shared = {
    label: `${name}, ${trigger}: starting stacks`,
    isLabelHidden: true,
    ...defined({ disabledReason, description }),
  };
  return {
    isToggle: maxStacks === 1,
    toggle: {
      ...shared,
      label: `${name}, ${trigger}: on at the start`,
      isSelected: stacks > 0,
      onChange: (isOn: boolean) => {
        onChange(isOn ? 1 : 0);
      },
    },
    stepper: { ...shared, value: stacks, maxValue: maxStacks, onChange },
  };
};
