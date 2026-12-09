import { RadioButton, RadioField } from 'react-aria-components';

import * as styles from './ScenarioOption.css';
import { useScenarioOption } from './ScenarioOption.hooks';

export type ScenarioOptionProps = {
  /** Its value in the radio group it is in. */
  readonly id: string;
  readonly name: string;
  /** What it is: "Any enemy from the game, at any level." */
  readonly description: string;
  /** Why it can't be chosen, shown in place of its description. */
  readonly disabledReason?: string;
};

/** One kind of target, a card in a radio group: Clem, one enemy, a battle group or a custom enemy. */
export const ScenarioOption = (props: ScenarioOptionProps) => {
  const { radio, text } = useScenarioOption(props);
  return (
    <RadioField {...radio}>
      <RadioButton className={styles.option}>
        <span className={styles.name}>{props.name}</span>
        <span className={styles.text}>{text}</span>
      </RadioButton>
    </RadioField>
  );
};
