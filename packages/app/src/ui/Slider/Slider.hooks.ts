import { useId } from 'react';

import { formatUnit, UNITS } from '@/format/units';

import { defined } from '../props';
import type { SliderProps } from './Slider';

/** A slider has no description of its own in React Aria, so its thumb points at the note. */
export const useSlider = (props: SliderProps) => {
  const { value, defaultValue, onChange, minValue, maxValue, step, unit = 'count' } = props;
  const noteId = useId();
  const note = props.disabledReason ?? props.description;
  return {
    slider: {
      minValue,
      maxValue,
      formatOptions: UNITS[unit].format,
      ...defined({ value, defaultValue, onChange, step }),
      ...(props.disabledReason !== undefined && { isDisabled: true }),
    },
    thumb: note === undefined ? {} : { 'aria-describedby': noteId },
    note,
    noteId,
    format: (shown: number) => formatUnit(shown, unit),
  };
};
