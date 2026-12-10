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
};

type Step = {
  readonly label: string;
  readonly icon: 'minus' | 'plus';
  readonly onPress?: () => void;
};

/** A step past its end has no button; a gap keeps the other in place. */
const StepButton = ({ label, icon, onPress }: Step) =>
  onPress === undefined ? (
    <span className={styles.gap} />
  ) : (
    <AriaButton
      className={styles.button}
      aria-label={label}
      excludeFromTabOrder
      preventFocusOnPress
      onPress={onPress}
    >
      <Icon name={icon} />
    </AriaButton>
  );

/**
 * A mod's rank down and up by one, on its card in a slot. The slot takes + and − by keyboard, so
 * these stay out of the Tab order.
 */
export const RankStep = (props: RankStepProps) => {
  const { lower, raise } = useRankStep(props);
  return (
    <span className={styles.step}>
      <StepButton {...lower} />
      <StepButton {...raise} />
    </span>
  );
};
