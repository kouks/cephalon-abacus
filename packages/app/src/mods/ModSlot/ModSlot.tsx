import type { Polarity } from '@abacus/data/schema/module';
import { Button as AriaButton } from 'react-aria-components';

import { Button } from '@/ui/Button/Button';
import { Icon } from '@/ui/Icon/Icon';

import { ModCard } from '../ModCard/ModCard';
import { PolarityIcon } from '../PolarityIcon/PolarityIcon';
import type { SlotKind } from '../problems';
import type { Equipped } from '../slots';
import * as styles from './ModSlot.css';
import { useModSlot } from './ModSlot.hooks';

export type ModSlotProps = {
  readonly kind: SlotKind;
  /** Its name for screen readers: "Slot 3", "Exilus", "Arcane". */
  readonly label: string;
  readonly polarity?: Polarity;
  readonly equipped?: Equipped;
  /** Why what is in it is wrong here, said beside it. */
  readonly problem?: string;
  /** Pick what goes in it. */
  readonly onPress: () => void;
  /** A mod dropped on it, by id, and the rank the picker chose for it, if it did. */
  readonly onDrop: (modId: string, rank: number | undefined) => void;
  readonly onRemove?: () => void;
};

const EMPTY: Readonly<Record<SlotKind, string>> = {
  mod: 'Add mod',
  exilus: 'Add exilus mod',
  arcane: 'Add arcane',
};

const Empty = ({
  kind,
  polarity,
}: {
  readonly kind: SlotKind;
  readonly polarity: Polarity | undefined;
}) => (
  <span className={styles.empty}>
    {polarity !== undefined && (
      <span className={styles.corner}>
        <PolarityIcon polarity={polarity} />
      </span>
    )}
    <Icon name="plus" />
    {EMPTY[kind]}
  </span>
);

const Foot = ({
  equipped,
  problem,
  onRemove,
  problemId,
}: ModSlotProps & { readonly problemId: string }) => (
  <div className={styles.foot}>
    {problem !== undefined && (
      <span id={problemId} className={styles.problem}>
        {problem}
      </span>
    )}
    {equipped !== undefined && onRemove !== undefined && (
      <Button
        icon="close"
        label={`Remove ${equipped.mod.name}`}
        variant="ghost"
        onPress={onRemove}
      />
    )}
  </div>
);

/**
 * A place for a mod, an exilus mod or an arcane. Pressing it picks what goes in, and a mod dragged
 * from the picker drops in, by pointer or keyboard. A problem is said in words, not only colour.
 */
export const ModSlot = (props: ModSlotProps) => {
  const slot = useModSlot(props);
  const { equipped, polarity, problem } = props;
  return (
    <div className={styles.slot}>
      <div
        ref={slot.ref}
        className={styles.zone}
        data-drop-target={slot.isDropTarget || undefined}
        {...slot.dropProps}
      >
        <AriaButton
          className={problem === undefined ? styles.button : styles.problemButton}
          aria-label={slot.name}
          {...slot.describedBy}
          onPress={props.onPress}
        >
          {equipped === undefined ? (
            <Empty kind={props.kind} polarity={polarity} />
          ) : (
            <ModCard {...equipped} {...slot.card} />
          )}
        </AriaButton>
      </div>
      <Foot {...props} problemId={slot.problemId} />
    </div>
  );
};
