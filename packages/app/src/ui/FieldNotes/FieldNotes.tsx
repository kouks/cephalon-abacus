import { FieldError, Text } from 'react-aria-components';

import * as control from '../Control.css';
import type { FieldProps } from '../field';

export type FieldNotesProps = Pick<FieldProps, 'description' | 'errorMessage' | 'disabledReason'>;

/** Under a field: why it is disabled, or its description, and what is wrong with it. */
export const FieldNotes = ({ description, errorMessage, disabledReason }: FieldNotesProps) => {
  const note = disabledReason ?? description;
  return (
    <>
      {note !== undefined && (
        <Text slot="description" className={control.description}>
          {note}
        </Text>
      )}
      <FieldError className={control.error}>{errorMessage}</FieldError>
    </>
  );
};
