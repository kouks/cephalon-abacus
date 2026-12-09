import type { Key } from 'react-aria-components';

import { fieldStateOf } from '../field';
import { defined } from '../props';
import type { SelectProps } from './Select';

/** The ids are strings; React Aria's keys may be numbers, or none once cleared. */
export const useSelect = (props: SelectProps) => {
  const { value, defaultValue, onChange, placeholder } = props;
  const handleChange = (key: Key | null) => {
    if (key !== null) onChange?.(String(key));
  };
  return {
    select: {
      ...fieldStateOf(props),
      ...defined({ value, defaultValue, placeholder }),
      onChange: handleChange,
    },
  };
};
