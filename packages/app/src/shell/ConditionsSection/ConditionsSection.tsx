import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { AttackMetrics } from '@abacus/engine';

import { BuffChip } from '@/buffs/BuffChip/BuffChip';
import { BuffPicker } from '@/buffs/BuffPicker/BuffPicker';
import { CombatPanel } from '@/combat/CombatPanel/CombatPanel';
import { ConditionalList } from '@/conditions/ConditionalList/ConditionalList';
import { EvolutionPicker } from '@/incarnon/EvolutionPicker/EvolutionPicker';
import { EffortFields } from '@/target/EffortFields/EffortFields';
import { band, ruled } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { Panel } from '@/ui/Panel/Panel';
import { head, heading, summary } from '@/ui/Fold.css';
import { Popover } from '@/ui/Popover/Popover';

import type { Build } from '../builds';
import * as styles from './ConditionsSection.css';
import { useConditionsSection } from './ConditionsSection.hooks';

export type ConditionsSectionProps = {
  readonly library: Library;
  readonly build: Build;
  /** The scenario on screen: the build's, with the target and run settings the builds share. */
  readonly scenario: Scenario;
  /** The engine's numbers for each firing mode, whose first hit lists the conditionals. */
  readonly attacks?: readonly AttackMetrics[];
  readonly onChange: (build: Build) => void;
  /** A combat setting's change, which can be the build's or the fight's. */
  readonly onScenarioChange: (scenario: Scenario) => void;
};

type Section = ReturnType<typeof useConditionsSection>;

const BuffsPanel = ({ chips, picker }: Pick<Section, 'chips' | 'picker'>) => (
  <Panel
    variant="part"
    title="Buffs and debuffs"
    actions={
      <Popover
        label="Buffs and debuffs to add"
        trigger={
          <Button variant="secondary" icon="plus">
            Add buff or debuff
          </Button>
        }
      >
        <BuffPicker {...picker} />
      </Popover>
    }
  >
    {chips.length === 0 ? (
      <EmptyState title="No buffs or debuffs">
        Abilities and blessings on the player, and debuffs on the enemy, show here.
      </EmptyState>
    ) : (
      <div className={styles.chips}>
        {chips.map(({ key, ...chip }) => (
          <BuffChip key={key} {...chip} />
        ))}
      </div>
    )}
  </Panel>
);

/**
 * What is true in the fight: its settings, where the shots go, the build's conditionals and buffs,
 * a part each, and Incarnon form under them. A button folds it to a line that names what isn't at
 * its default.
 */
export const ConditionsSection = (props: ConditionsSectionProps) => {
  const section = useConditionsSection(props);
  return (
    <section aria-labelledby={section.headingId} className={band}>
      <div className={`${head} ${section.isOpen ? styles.open : styles.head}`}>
        <Button
          variant="ghost"
          icon={section.isOpen ? 'chevronDown' : 'chevronRight'}
          label={section.toggleLabel}
          isExpanded={section.isOpen}
          onPress={section.handleToggle}
        />
        <h2 id={section.headingId} className={heading}>
          Fight conditions
        </h2>
        {!section.isOpen && <span className={summary}>{section.summary}</span>}
      </div>
      {section.isOpen && (
        <>
          <div className={`${ruled} ${styles.parts}`}>
            <CombatPanel {...section.combat} />
            <Panel variant="part" title="Effort">
              <EffortFields {...section.effort} />
            </Panel>
            <ConditionalList {...section.conditionals} />
            <BuffsPanel {...section} />
          </div>
          <EvolutionPicker {...section.incarnon} />
        </>
      )}
    </section>
  );
};
