import type { Trigger } from '@abacus/data/schema/condition';
import type { Conditionals } from '@abacus/data/schema/conditionals';

import { DamageText } from '@/damage/DamageText/DamageText';
import { Button } from '@/ui/Button/Button';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { NumberField, type NumberFieldProps } from '@/ui/NumberField/NumberField';

import type { Switched } from '../conditionals';
import { ConditionalRow, type ConditionalRowProps } from '../ConditionalRow/ConditionalRow';
import type { PlayerReader } from '../playerReaders';
import * as styles from './ConditionalList.css';
import { useConditionalList } from './ConditionalList.hooks';

export type ConditionalListProps = {
  /** The build's conditionals, as the engine lists them in a hit's trace. */
  readonly switches: readonly Switched[];
  readonly conditionals: Conditionals;
  /** The build's `aiming`, which sets every `whileAiming` conditional. */
  readonly isAiming: boolean;
  readonly onChange: (conditionals: Conditionals) => void;
  /** Kills elsewhere, which earn on-kill stacks in a fight (`killRateOf`). Absent: none earn any. */
  readonly killRate?: NumberFieldProps;
  /** Ability casts, which earn on-cast stacks in a fight (`castRateOf`). Absent: none earn any. */
  readonly castRate?: NumberFieldProps;
  /** What the fight's kills are besides kills (`killTriggersOf`, ABA-424, ABA-667). Absent: nothing. */
  readonly kills?: readonly Trigger[];
  /** A note for each module that counts a status on the target, which is set there (`statusNotesOf`). */
  readonly statusNotes?: readonly { readonly key: string; readonly text: string }[];
  /** Opens the target, where its statuses are set. */
  readonly onSetStatuses?: () => void;
  /** The modules that read the player's armor, shields or energy, with their fields (`playerReadersOf`). */
  readonly readers?: readonly PlayerReader[];
  /** What spends them: "shot", or a melee weapon's "swing" (ABA-384). Absent: a shot. */
  readonly shot?: string;
  /** Whether the next shot spends a conditional's stacks. Absent: none does. */
  readonly isSpent?: (switched: Switched) => boolean;
  /** Reloading by holstering, where something reloads the weapon while holstered (`holsterRowOf`). */
  readonly holster?: ConditionalRowProps;
  /** The buffs and debuffs in the fight: their chips set their conditionals, as Vicious Bond's hits. */
  readonly buffIds?: readonly string[];
};

type List = ReturnType<typeof useConditionalList>;

/** What a row's control sets, and buttons that set them all. */
const All = ({ allOn, allOff }: Pick<List, 'allOn' | 'allOff'>) => (
  <div className={styles.all}>
    <span className={styles.lead}>Start stacks · the fight earns the rest</span>
    <Button variant="secondary" {...allOn}>
      Turn all on
    </Button>
    <Button variant="secondary" {...allOff}>
      Turn all off
    </Button>
  </div>
);

/**
 * A build's conditionals and the stacks each starts with, reloading by holstering, then the kills
 * elsewhere and ability casts that earn on-kill and on-cast stacks again in the fight. Flush, a rule under each row: what holds
 * it names it.
 */
export const ConditionalList = (props: ConditionalListProps) => {
  const list = useConditionalList(props);
  return (
    <div className={styles.list}>
      {list.hasSwitches && <All {...list} />}
      {list.rows.map(({ key, ...row }) => (
        <ConditionalRow key={key} {...row} />
      ))}
      {props.holster !== undefined && <ConditionalRow {...props.holster} />}
      {list.statusNotes.map(({ key, text }) => (
        <div key={key} className={styles.status}>
          <p className={styles.statusText}>
            <DamageText>{text}</DamageText>
          </p>
          <Button variant="secondary" icon="chevronRight" {...list.setStatuses}>
            Set the target's statuses
          </Button>
        </div>
      ))}
      {list.isEmpty && (
        <div className={styles.empty}>
          <EmptyState title="No conditionals">
            Mods, arcanes and buffs that act on a kill, a headshot or a status show here.
          </EmptyState>
        </div>
      )}
      {list.rates.length > 0 && (
        <div className={styles.rates}>
          {list.rates.map((rate) => (
            <NumberField key={rate.label} {...rate} />
          ))}
        </div>
      )}
    </div>
  );
};
