import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { DamageText } from '@/damage/DamageText/DamageText';
import { EnemyFields } from '@/target/EnemyFields/EnemyFields';
import { FormationColumn } from '@/target/FormationColumn/FormationColumn';
import { GroupSetup } from '@/target/GroupSetup/GroupSetup';
import { RosterColumn } from '@/target/RosterColumn/RosterColumn';
import { TargetColumns } from '@/target/TargetColumns/TargetColumns';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Icon } from '@/ui/Icon/Icon';
import { defined } from '@/ui/props';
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

/** The steps after the kind: Clem's stats, or a battle group's formation and roster. */
const stepsOf = ({ clem, group }: Target) => {
  if (clem !== undefined) {
    return [{ id: 'clem', title: 'Stats', content: <ClemColumn {...clem} /> }];
  }
  if (group === undefined) return [];
  const { context, formation, roster, problems } = group;
  return [
    {
      id: 'formation',
      title: 'Formation',
      pick: formation,
      content: <FormationColumn {...context} />,
    },
    {
      id: 'roster',
      title: 'Roster',
      ...defined({ pick: roster }),
      content: <RosterColumn {...context} problems={problems} />,
    },
  ];
};

/** The last step: the enemy as the fight starts, or the battle group and its map. */
const Setup = ({ group, setup }: Target) => {
  if (group !== undefined) {
    return <GroupSetup {...group.context} {...defined({ layout: group.layout })} />;
  }
  return setup && <EnemyFields {...setup} />;
};

/**
 * What the build fights, as a walk of steps side by side: Clem and its stats, one enemy by faction
 * and name, or a battle group by formation and roster (an enemy of the player's own is to come),
 * then the target as the fight starts. Use this target sets them; Cancel leaves the scenario as it
 * was. Where the shots go is the fight conditions' (ABA-254).
 */
export const TargetDialog = (props: TargetDialogProps) => {
  const target = useTargetDialog(props);
  return (
    <Dialog
      title="Change target"
      size="xl"
      isFlush
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      actions={
        <>
          {target.toFix === undefined ? (
            <Summary parts={target.summary} />
          ) : (
            <p className={styles.toFix}>
              <Icon name="warning" />
              {target.toFix}
            </p>
          )}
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
        more={stepsOf(target)}
        {...(target.setup !== undefined && { setup: <Setup {...target} /> })}
      />
    </Dialog>
  );
};
