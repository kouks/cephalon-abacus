import { useId } from 'react';

import type { ConditionalRowProps } from './ConditionalRow';

/** A row of one stack is a switch; of more, a stepper. Both name the row for screen readers. */
export const useConditionalRow = (props: ConditionalRowProps) => {
  const { name, trigger, stacks = 0, maxStacks = 0, onChange } = props;
  const isToggle = maxStacks === 1;
  const nameId = useId();
  const fieldsId = useId();
  const hasControl = onChange !== undefined && props.setBy === undefined;
  return {
    isToggle,
    /** A switch or a stepper, where it has a switch the row sets. */
    hasControl,
    /** What the tutorial's ring goes round (ABA-624). */
    mark: hasControl ? 'conditional' : undefined,
    /** Under a stepper: what its stacks count. Its name says it too, so screen readers skip it. */
    noun: isToggle || props.setBy !== undefined ? undefined : props.noun,
    nameId,
    fieldsId,
    fieldsLabel: `${nameId} ${fieldsId}`,
    toggle: {
      isLabelHidden: true,
      label: `${name}, ${trigger}: on at the start`,
      isSelected: stacks > 0,
      onChange: (isOn: boolean) => {
        onChange?.(isOn ? 1 : 0);
      },
    },
    stepper: {
      label: `${name}, ${trigger}: ${props.noun ?? 'starting stacks'}`,
      isLabelHidden: true,
      value: stacks,
      maxValue: maxStacks,
      onChange: (value: number) => {
        onChange?.(value);
      },
    },
  };
};
