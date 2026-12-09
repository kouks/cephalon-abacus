import type { Key } from 'react-aria-components';

import { fieldStateOf } from '../field';
import { defined } from '../props';
import type { ComboBoxProps } from './ComboBox';

/** As a Select's: string ids, and a cleared input picks nothing rather than calling back. */
export const useComboBox = (props: ComboBoxProps) => {
  const { value, defaultValue, onChange } = props;
  const handleChange = (key: Key | null) => {
    if (key !== null) onChange?.(String(key));
  };
  return {
    comboBox: {
      ...fieldStateOf(props),
      ...defined({ value, defaultValue }),
      onChange: handleChange,
    },
  };
};
