import { useEffect, useState } from 'react';
import type { Key } from 'react-aria-components';

import { fieldStateOf } from '../field';
import { defined } from '../props';
import type { ComboBoxProps } from './ComboBox';

/**
 * A value of null that stays null, as where each pick adds one more (ABA-594), shows the pick for a
 * moment: React Aria shuts its list and empties its text only as the value changes.
 */
const usePicked = (value: string | null | undefined) => {
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    if (picked !== null) setPicked(null);
  }, [picked]);
  return { shown: value === null ? picked : value, setPicked };
};

/**
 * As a Select's: string ids, and a cleared input picks nothing rather than calling back. Typing
 * finds an option by its label or its keywords.
 */
export const useComboBox = (props: ComboBoxProps) => {
  const { value, defaultValue, onChange, options } = props;
  const { shown, setPicked } = usePicked(value);
  const searchable = new Map(
    options.map(({ label, keywords }) => [label, `${label} ${keywords ?? ''}`.toLowerCase()]),
  );
  const handleFilter = (text: string, input: string) =>
    (searchable.get(text) ?? text.toLowerCase()).includes(input.toLowerCase());
  const handleChange = (key: Key | null) => {
    if (key === null) return;
    setPicked(String(key));
    onChange?.(String(key));
  };
  return {
    comboBox: {
      ...fieldStateOf(props),
      ...defined({ value: shown, defaultValue }),
      onChange: handleChange,
      defaultFilter: handleFilter,
    },
  };
};
