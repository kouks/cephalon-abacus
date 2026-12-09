import type { ScenarioOptionProps } from './ScenarioOption';

/** The radio's props, and its line under the name: what it is, or why it can't be chosen. */
export const useScenarioOption = ({ id, description, disabledReason }: ScenarioOptionProps) => ({
  radio: { value: id, isDisabled: disabledReason !== undefined },
  text: disabledReason ?? description,
});
