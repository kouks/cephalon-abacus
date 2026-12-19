import type { ReactNode } from 'react';
import { RadioButton, RadioField } from 'react-aria-components';

import { Icon } from '@/ui/Icon/Icon';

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
  /** A picture of it before its words, which say what it shows: a formation's. */
  readonly picture?: ReactNode;
};

/**
 * A row of a radio group, a step of the target's walk: a kind of target, Clem, one enemy, a battle
 * group or a custom enemy, or a battle group's formation. The one chosen points on to the next step.
 */
export const ScenarioOption = (props: ScenarioOptionProps) => {
  const { radio, text } = useScenarioOption(props);
  return (
    <RadioField {...radio} className={styles.field}>
      <RadioButton className={styles.option}>
        {props.picture !== undefined && (
          <span aria-hidden="true" className={styles.picture}>
            {props.picture}
          </span>
        )}
        <span className={styles.words}>
          <span className={styles.name}>{props.name}</span>
          <span className={styles.text}>{text}</span>
        </span>
        <span className={styles.next}>
          <Icon name="chevronRight" />
        </span>
      </RadioButton>
    </RadioField>
  );
};
