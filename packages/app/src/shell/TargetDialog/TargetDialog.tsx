import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { DamageText } from '@/damage/DamageText/DamageText';
import { EnemyFields } from '@/target/EnemyFields/EnemyFields';
import { TargetColumns } from '@/target/TargetColumns/TargetColumns';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Select } from '@/ui/Select/Select';
import { Switch } from '@/ui/Switch/Switch';

import * as styles from './TargetDialog.css';
import { useTargetDialog } from './TargetDialog.hooks';

export type TargetDialogProps = {
  readonly library: Library;
  readonly scenario: Scenario;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** The scenario against the target picked, set up as the dialog left it. */
  readonly onChange: (scenario: Scenario) => void;
};

type Target = ReturnType<typeof useTargetDialog>;

/** Clem's stats as a card of rows, each name beside its value, a layer's switch at its row's end. */
const ClemColumn = ({ rows, layers, countsAs }: NonNullable<Target['clem']>) => (
  <div className={styles.clem}>
    <dl className={styles.stats}>
      {rows.map(({ id, term, value }) => {
        const layer = layers.get(id);
        return (
          <div key={id} className={styles.stat}>
            <dt className={styles.term}>{term}</dt>
            <dd className={styles.value}>{value}</dd>
            {layer !== undefined && (
              <dd className={styles.toggle}>
                <Switch {...layer} />
              </dd>
            )}
          </div>
        );
      })}
    </dl>
    <Select {...countsAs} />
  </div>
);

/** "Lancer · level 165": the target's name first, in bold. */
const Summary = ({ parts: [name, ...rest] }: { readonly parts: readonly string[] }) => (
  <p className={styles.summary}>
    <span className={styles.name}>{name}</span>
    <DamageText>{rest.map((part) => ` · ${part}`).join('')}</DamageText>
  </p>
);

/**
 * What the build fights, as a walk of steps side by side: Clem and its stats, or one enemy by
 * faction and name (a battle group and an enemy of the player's own to come), then the enemy as the
 * fight starts. Use this target sets them; Cancel leaves the
 * scenario as it was. Where the shots go is the fight conditions' (ABA-254).
 */
export const TargetDialog = (props: TargetDialogProps) => {
  const target = useTargetDialog(props);
  const clem = target.clem && {
    id: 'clem',
    title: 'Stats',
    content: <ClemColumn {...target.clem} />,
  };
  return (
    <Dialog
      title="Change target"
      size="xl"
      isFlush
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      actions={
        <>
          <Summary parts={target.summary} />
          <Button variant="secondary" onPress={target.handleCancel}>
            Cancel
          </Button>
          <Button variant="primary" {...target.use}>
            Use this target
          </Button>
        </>
      }
    >
      <TargetColumns
        {...target.columns}
        more={clem === undefined ? [] : [clem]}
        setup={target.setup && <EnemyFields {...target.setup} />}
      />
    </Dialog>
  );
};
