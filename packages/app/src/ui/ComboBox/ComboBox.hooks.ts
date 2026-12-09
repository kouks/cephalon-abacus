import type { Key } from 'react-aria-components';

import { fieldStateOf } from '../field';
import { defined } from '../props';
import type { ComboBoxProps } from './ComboBox';

/**
 * As a Select's: string ids, and a cleared input picks nothing rather than calling back. Typing
 * finds an option by its label or its keywords.
 */
export const useComboBox = (props: ComboBoxProps) => {
  const { value, defaultValue, onChange, options } = props;
  const searchable = new Map(
    options.map(({ label, keywords }) => [label, `${label} ${keywords ?? ''}`.toLowerCase()]),
  );
  const handleFilter = (text: string, input: string) =>
    (searchable.get(text) ?? text.toLowerCase()).includes(input.toLowerCase());
  const handleChange = (key: Key | null) => {
    if (key !== null) onChange?.(String(key));
  };
  return {
    comboBox: {
      ...fieldStateOf(props),
      ...defined({ value, defaultValue }),
      onChange: handleChange,
      defaultFilter: handleFilter,
    },
  };
};
