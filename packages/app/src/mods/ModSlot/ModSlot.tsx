import type { Polarity } from '@abacus/data/schema/module';
import { Button as AriaButton } from 'react-aria-components';

import * as control from '@/ui/Control.css';
import { Icon } from '@/ui/Icon/Icon';
import { defined } from '@/ui/props';
import { Tooltip } from '@/ui/Tooltip/Tooltip';

import { ArcaneHexagon } from '../ArcaneHexagon/ArcaneHexagon';
import { corner } from '../Corner.css';
import type { DroppedMod } from '../drag';
import { ModCard } from '../ModCard/ModCard';
import { PolarityIcon } from '../PolarityIcon/PolarityIcon';
import { Polarizer } from '../Polarizer/Polarizer';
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
  /** Its mod's rank, by the − and + on its card, or those keys. */
  readonly onRankChange?: (rank: number) => void;
  /** A polarity Forma gives it, by the button on its corner, which shows its polarity then. */
  readonly onPolarize?: (polarity: Polarity | 'none') => void;
  /** The next mod picked goes in it: a dashed accent outline, and said in its description. */
  readonly isNext?: true;
};

const PLUS = <Icon name="plus" />;

type EmptyProps = {
  readonly kind: SlotKind;
  readonly text: string;
  readonly polarity: Polarity | undefined;
};

/** A dashed box and a plus; an arcane's plus is in a dashed hexagon, where its card's will be. */
const Empty = ({ kind, text, polarity }: EmptyProps) => (
  <span className={kind === 'arcane' ? styles.emptyArcane : styles.empty}>
    {polarity !== undefined && (
      <span className={styles.corner}>
        <PolarityIcon polarity={polarity} />
      </span>
    )}
    {kind === 'arcane' ? <ArcaneHexagon>{PLUS}</ArcaneHexagon> : PLUS}
    {text}
  </span>
);

/** On the card where there is one, so it moves as it opens and stays under another opened card. */
const Badge = ({ problem }: { readonly problem: string | undefined }) =>
  problem !== undefined && (
    <span className={styles.badge} aria-hidden="true">
      <Icon name="warning" />
    </span>
  );

/** On the slot's corner, whatever its card does, so it stays where the pointer goes (ABA-322). */
const Polarity = ({ label, polarity, onPolarize }: ModSlotProps) =>
  onPolarize !== undefined && (
    <span className={corner}>
      <Polarizer slotLabel={label} polarity={polarity} onChange={onPolarize} />
    </span>
  );

type SaidProps = {
  readonly id: string;
  readonly problem: string | undefined;
  readonly isNext: true | undefined;
};

/** What its button's description says, in hidden spans: its problem, and that it is next. */
const Said = ({ id, problem, isNext }: SaidProps) => (
  <>
    {problem !== undefined && (
      <span id={id} className={control.hidden}>
        {problem}
      </span>
    )}
    {isNext && (
      <span id={`${id}-next`} className={control.hidden}>
        The next mod picked goes here
      </span>
    )}
  </>
);

/**
 * A place for a mod, an exilus mod or an arcane, which its mod fills. Pressing it picks what goes
 * in; a mod dragged from the picker or another slot drops in, and one dragged off goes. Filled, its
 * button lies over its card, under the card's − and + for its rank. Its polarity is a button on its
 * corner, where Forma can change it, which stays put as the card opens. A problem is a badge, and said in words: its tooltip and its
 * description.
 */
export const ModSlot = (props: ModSlotProps) => {
  const slot = useModSlot(props);
  const { equipped, polarity, problem } = props;
  const button = (
    <AriaButton {...slot.button}>
      {equipped === undefined && (
        <Empty
          kind={props.kind}
          text={slot.emptyText}
          polarity={props.onPolarize ? undefined : polarity}
        />
      )}
    </AriaButton>
  );
  const press = problem === undefined ? button : <Tooltip content={problem}>{button}</Tooltip>;
  const badge = <Badge problem={problem} />;
  return (
    <div ref={slot.ref} {...slot.zone}>
      {equipped === undefined ? (
        <>
          {press}
          {badge}
        </>
      ) : (
        <ModCard
          {...equipped}
          {...slot.card}
          isCollapsible
          isDragged={slot.isDragged}
          press={press}
          {...defined({ onRankChange: props.onRankChange })}
        >
          {badge}
        </ModCard>
      )}
      <Polarity {...props} />
      <Said id={slot.problemId} problem={problem} isNext={props.isNext} />
    </div>
  );
};
