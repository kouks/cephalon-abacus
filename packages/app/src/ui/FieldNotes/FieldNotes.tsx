import { FieldError, Text } from 'react-aria-components';

import * as control from '../Control.css';
import type { FieldProps } from '../field';

export type FieldNotesProps = Pick<
  FieldProps,
  'description' | 'errorMessage' | 'disabledReason'
> & {
  /** For screen readers alone. */
  readonly isHidden?: boolean;
};

/** Under a field: why it is disabled, or its description, and what is wrong with it. */
export const FieldNotes = (props: FieldNotesProps) => {
  const note = props.disabledReason ?? props.description;
  const isHidden = props.isHidden === true;
  return (
    <>
      {note !== undefined && (
        <Text slot="description" className={isHidden ? control.hidden : control.description}>
          {note}
        </Text>
      )}
      <FieldError className={isHidden ? control.hidden : control.error}>
        {props.errorMessage}
      </FieldError>
    </>
  );
};
