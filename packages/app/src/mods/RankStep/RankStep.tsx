import { Button as AriaButton } from 'react-aria-components';

import { Icon } from '@/ui/Icon/Icon';

import * as styles from './RankStep.css';
import { useRankStep } from './RankStep.hooks';

export type RankStepProps = {
  /** The mod's name, for the buttons' names: "Raise Serration's rank". */
  readonly name: string;
  readonly rank: number;
  readonly max: number;
  readonly onChange: (rank: number) => void;
  /** Either side of an arcane's hexagon, not in a mod card's foot. */
  readonly isAround?: boolean;
};

type Step = {
  readonly label: string;
  readonly icon: 'minus' | 'plus';
  readonly isDisabled: boolean;
  readonly onPress: () => void;
};

const StepButton = ({ label, icon, isDisabled, onPress }: Step) => (
  <AriaButton
    className={styles.button}
    aria-label={label}
    excludeFromTabOrder
    preventFocusOnPress
    isDisabled={isDisabled}
    onPress={onPress}
  >
    <Icon name={icon} />
  </AriaButton>
);

/**
 * A mod's rank down and up by one, on its card in a slot, both always there, the one at its end
 * disabled. The slot takes + and − by keyboard, so these stay out of the Tab order.
 */
export const RankStep = (props: RankStepProps) => {
  const { lower, raise } = useRankStep(props);
  return (
    <span className={props.isAround === true ? styles.around : styles.step}>
      <StepButton {...lower} />
      <StepButton {...raise} />
    </span>
  );
};
