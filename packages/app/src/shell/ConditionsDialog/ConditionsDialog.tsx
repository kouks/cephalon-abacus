import type { ReactNode } from 'react';

import { BuffChip, type BuffChipProps } from '@/buffs/BuffChip/BuffChip';
import { BuffPicker, type BuffPickerProps } from '@/buffs/BuffPicker/BuffPicker';
import { CombatPanel, type CombatPanelProps } from '@/combat/CombatPanel/CombatPanel';
import {
  ConditionalList,
  type ConditionalListProps,
} from '@/conditions/ConditionalList/ConditionalList';
import { EffortFields, type EffortFieldsProps } from '@/target/EffortFields/EffortFields';
import { ruled } from '@/ui/Band.css';
import { Dialog } from '@/ui/Dialog/Dialog';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { Panel } from '@/ui/Panel/Panel';
import { Tabs } from '@/ui/Tabs/Tabs';

import type { CONDITIONS_TABS, ConditionsTab } from '../conditionsSummary';
import { WarframeTab, type WarframeTabProps } from '../WarframeTab/WarframeTab';
import * as styles from './ConditionsDialog.css';

export type ConditionsDialogProps = {
  /** What the build's tab says, beside the title: "A · Felarx". */
  readonly buildName: string;
  /** The tabs the weapon has: `tabsFor`. */
  readonly tabs: readonly (typeof CONDITIONS_TABS)[number][];
  /** The tab it is open at, or none while it is closed. */
  readonly tab: ConditionsTab | undefined;
  readonly onTabChange: (tab: ConditionsTab | undefined) => void;
  readonly warframe: WarframeTabProps;
  readonly combat: CombatPanelProps;
  readonly effort: EffortFieldsProps;
  readonly conditionals: ConditionalListProps;
  /** A chip of each buff in the fight. */
  readonly chips: readonly (BuffChipProps & { readonly key: string })[];
  readonly picker: BuffPickerProps;
  /** A dialog over it: the target's, where a status a module counts is set. */
  readonly children?: ReactNode;
};

const InTheFight = ({ chips }: Pick<ConditionsDialogProps, 'chips'>) => (
  <div className={styles.chosen}>
    <Panel variant="part" title="In the fight">
      {chips.length === 0 ? (
        <EmptyState title="None yet">
          Tick an ability or blessing on the player, or a debuff on the enemy, to add it.
        </EmptyState>
      ) : (
        chips.map(({ key, ...chip }) => <BuffChip key={key} {...chip} />)
      )}
    </Panel>
  </div>
);

/** What each tab holds, by its id. */
const contentOf = (props: ConditionsDialogProps) => ({
  warframe: <WarframeTab {...props.warframe} />,
  combat: (
    <div className={`${ruled} ${styles.halves}`}>
      <CombatPanel {...props.combat} />
      <Panel variant="part" title="Effort">
        <EffortFields {...props.effort} />
      </Panel>
    </div>
  ),
  conditionals: <ConditionalList {...props.conditionals} />,
  buffs: (
    <div className={styles.buffs}>
      <div className={styles.all}>
        <BuffPicker {...props.picker} />
      </div>
      <InTheFight chips={props.chips} />
    </div>
  ),
});

/**
 * What is true in the fight, a tab each: the Warframe's aura, arcanes and stats, the combat settings
 * and where the shots go, the build's conditionals, and the buffs and debuffs, every one to tick on
 * the left and those in it on the right.
 */
export const ConditionsDialog = (props: ConditionsDialogProps) => {
  const content = contentOf(props);
  return (
    <Dialog
      title="Fight conditions"
      detail={props.buildName}
      size="lg"
      isFlush
      isOpen={props.tab !== undefined}
      onOpenChange={(isOpen) => {
        if (!isOpen) props.onTabChange(undefined);
      }}
    >
      <Tabs
        label="Fight conditions"
        selected={props.tab ?? 'warframe'}
        onChange={(id) => {
          props.onTabChange(props.tabs.find((tab) => tab.id === id)?.id);
        }}
        tabs={props.tabs.map(({ id, label }) => ({ id, label, content: content[id] }))}
      />
      {props.children}
    </Dialog>
  );
};
