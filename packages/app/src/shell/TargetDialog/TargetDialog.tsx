import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { EnemyContext } from '@/target/enemyFields';
import { EffortFields } from '@/target/EffortFields/EffortFields';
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

const ClemColumn = ({ rows, armor, countsAs }: NonNullable<Target['clem']>) => (
  <div className={styles.clem}>
    <dl className={styles.stats}>
      {rows.map(({ id, term, value }) => (
        <div key={id} className={styles.stat}>
          <dt className={styles.term}>{term}</dt>
          <dd className={styles.value}>
            {value}
            {id === 'armor' && <Switch {...armor} />}
          </dd>
        </div>
      ))}
    </dl>
    <Select {...countsAs} />
  </div>
);

const Setup = ({ ids, setup }: { readonly ids: Target['ids']; readonly setup: EnemyContext }) => (
  <div className={styles.setup}>
    <section aria-labelledby={ids.enemy} className={styles.part}>
      <h3 id={ids.enemy} className={styles.title}>
        Enemy setup
      </h3>
      <EnemyFields {...setup} />
    </section>
    <section aria-labelledby={ids.effort} className={styles.part}>
      <h3 id={ids.effort} className={styles.title}>
        Effort
      </h3>
      <EffortFields {...setup} />
    </section>
  </div>
);

/**
 * What the build fights: Clem, one enemy by faction and name, a battle group or an enemy of the
 * player's own, then the enemy as the fight starts and where the shots go. Use this target sets
 * them all; Cancel leaves the scenario as it was.
 */
export const TargetDialog = (props: TargetDialogProps) => {
  const target = useTargetDialog(props);
  const clem = target.clem && {
    id: 'clem',
    title: 'Clem',
    content: <ClemColumn {...target.clem} />,
  };
  return (
    <Dialog
      title="Change target"
      size="xl"
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      actions={
        <>
          <p className={styles.summary}>{target.summary}</p>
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
        aside={target.setup && <Setup ids={target.ids} setup={target.setup} />}
      />
    </Dialog>
  );
};
