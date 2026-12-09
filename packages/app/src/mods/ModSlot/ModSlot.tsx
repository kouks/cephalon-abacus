import type { Polarity } from '@abacus/data/schema/module';
import { Button as AriaButton } from 'react-aria-components';

import * as control from '@/ui/Control.css';
import { Icon } from '@/ui/Icon/Icon';
import { Tooltip } from '@/ui/Tooltip/Tooltip';

import type { DroppedMod } from '../drag';
import { ModCard } from '../ModCard/ModCard';
import { PolarityIcon } from '../PolarityIcon/PolarityIcon';
import type { SlotKind } from '../problems';
import type { Equipped, SlotId } from '../slots';
import * as styles from './ModSlot.css';
import { useModSlot } from './ModSlot.hooks';

export type ModSlotProps = {
  readonly id: SlotId;
  readonly kind: SlotKind;
  /** Its name for screen readers: "Slot 3", "Exilus", "Arcane". */
  readonly label: string;
  readonly polarity?: Polarity;
  readonly equipped?: Equipped;
  /** Why what is in it is wrong here: a badge on its card, its tooltip and its description. */
  readonly problem?: string;
  /** Pick what goes in it. */
  readonly onPress: () => void;
  /** A mod dropped on it, from the picker or, with `from`, from another slot. */
  readonly onDrop: (mod: DroppedMod) => void;
  /** Right-click, Delete, or a drag off the grid. */
  readonly onRemove: () => void;
  /** Alt and an arrow key: move its mod by that many slots. */
  readonly onNudge?: (by: number) => void;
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

/**
 * A place for a mod, an exilus mod or an arcane, which its mod fills. Pressing it picks what goes
 * in; a mod dragged from the picker or another slot drops in, and one dragged off goes. A problem
 * is a badge, and said in words: its tooltip and its description.
 */
export const ModSlot = (props: ModSlotProps) => {
  const slot = useModSlot(props);
  const { equipped, polarity, problem } = props;
  const button = (
    <AriaButton {...slot.button}>
      {equipped === undefined ? (
        <Empty kind={props.kind} polarity={polarity} />
      ) : (
        <ModCard {...equipped} {...slot.card} />
      )}
    </AriaButton>
  );
  return (
    <div ref={slot.ref} {...slot.zone}>
      {problem === undefined ? button : <Tooltip content={problem}>{button}</Tooltip>}
      {problem !== undefined && (
        <>
          <span className={styles.badge} aria-hidden="true">
            <Icon name="warning" />
          </span>
          <span id={slot.problemId} className={control.hidden}>
            {problem}
          </span>
        </>
      )}
    </div>
  );
};
