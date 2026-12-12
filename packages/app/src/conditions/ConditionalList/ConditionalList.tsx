import type { Conditionals } from '@abacus/data/schema/conditionals';

import { Button } from '@/ui/Button/Button';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { NumberField, type NumberFieldProps } from '@/ui/NumberField/NumberField';
import { Panel } from '@/ui/Panel/Panel';

import type { Switched } from '../conditionals';
import { ConditionalRow, type ConditionalRowProps } from '../ConditionalRow/ConditionalRow';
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
  /** Reloading by holstering, where something reloads the weapon while holstered (`holsterRowOf`). */
  readonly holster?: ConditionalRowProps;
};

/**
 * A build's conditionals and the stacks each starts with, reloading by holstering, then the kills
 * elsewhere that earn on-kill stacks again in the fight.
 */
export const ConditionalList = (props: ConditionalListProps) => {
  const list = useConditionalList(props);
  return (
    <Panel variant="part" title="Conditionals" summary="Start stacks · the fight earns the rest">
      {list.rows.length === 0 && props.holster === undefined && (
        <EmptyState title="No conditionals">
          Mods, arcanes and buffs that act on a kill, a headshot or a status show here.
        </EmptyState>
      )}
      {list.rows.length > 0 && (
        <div className={styles.all}>
          <Button variant="secondary" {...list.allOn}>
            Turn all on
          </Button>
          <Button variant="secondary" {...list.allOff}>
            Turn all off
          </Button>
        </div>
      )}
      {(list.rows.length > 0 || props.holster !== undefined) && (
        <div className={styles.rows}>
          {list.rows.map(({ key, ...row }) => (
            <ConditionalRow key={key} {...row} />
          ))}
          {props.holster !== undefined && <ConditionalRow {...props.holster} />}
        </div>
      )}
      {list.killRate !== undefined && (
        <div className={styles.kills}>
          <NumberField {...list.killRate} />
        </div>
      )}
    </Panel>
  );
};
