/** What every field takes besides its value. */
export type FieldProps = {
  readonly label: string;
  /** Help under the field. */
  readonly description?: string;
  /** Marks the field invalid, and says what is wrong under it. */
  readonly errorMessage?: string;
  /** Disables the field, and says why under it, in place of its description. */
  readonly disabledReason?: string;
};

/** The state a React Aria field takes from them: never `isInvalid={false}`. */
export const fieldStateOf = ({ disabledReason, errorMessage }: FieldProps) => ({
  ...(disabledReason !== undefined && { isDisabled: true }),
  ...(errorMessage !== undefined && { isInvalid: true }),
});
