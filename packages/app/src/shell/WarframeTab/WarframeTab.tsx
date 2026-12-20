import type { Library } from '@abacus/data/load/library';

import { ArcaneHexagon } from '@/mods/ArcaneHexagon/ArcaneHexagon';
import { ModCard } from '@/mods/ModCard/ModCard';
import { ShardCard } from '@/shards/ShardCard/ShardCard';
import { ShardPicker } from '@/shards/ShardPicker/ShardPicker';
import { ruled } from '@/ui/Band.css';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Panel } from '@/ui/Panel/Panel';
import { Select } from '@/ui/Select/Select';
import { Stepper } from '@/ui/Stepper/Stepper';

import type { Build } from '../builds';
import type { Gains } from '../modSlots';
import * as styles from './WarframeTab.css';
import { useWarframeTab } from './WarframeTab.hooks';

export type WarframeTabProps = {
  readonly library: Library;
  readonly build: Build;
  /** What each module adds to burst DPS, by its id. */
  readonly gains: Gains;
  readonly onChange: (build: Build) => void;
};

type Tab = ReturnType<typeof useWarframeTab>;

type Slot = Tab['slots'][number];

type ShardSlot = Tab['shards'][number];

const SlotColumn = (slot: Slot) => {
  const { label, options, value, equipped, onChange, onRankChange } = slot;
  return (
    <div className={styles.slot}>
      <Select label={label} options={options} value={value} onChange={onChange} />
      {equipped === undefined ? (
        <div className={slot.isArcane ? styles.emptyArcane : styles.empty}>
          {slot.isArcane && <ArcaneHexagon />}
          {slot.emptyLabel}
        </div>
      ) : (
        // A right-click empties it, as on a mod slot; its Select's None does by keyboard.
        <div className={styles.card} onContextMenu={slot.handleContextMenu}>
          <ModCard {...equipped} isCollapsible onRankChange={onRankChange} />
        </div>
      )}
    </div>
  );
};

/** A shard's slot: its picker, and its crystal and bonus under it, emptied by a right-click too. */
const ShardColumn = ({
  label,
  shards,
  value,
  strength,
  equipped,
  onChange,
  ...slot
}: ShardSlot) => (
  <div className={styles.slot}>
    <ShardPicker {...{ label, shards, value, strength, onChange }} />
    <div onContextMenu={equipped === undefined ? undefined : slot.handleContextMenu}>
      <ShardCard mod={equipped?.mod} emptyLabel={slot.emptyLabel} />
    </div>
  </div>
);

/**
 * The fight conditions' Warframe tab (ABA-356): its aura and two Warframe arcanes, picked by name,
 * each card with its rank and gain under its slot's Select, emptied by a right-click or None; its
 * five Archon Shards the same way, each picked from a list by colour (ABA-555), a crystal with its
 * bonus under it (ABA-230); and beside them its
 * stats, plain fields, which the modules that read them scale with, and how many pieces it wears of
 * each set whose bonus reaches the weapon (ABA-531).
 */
export const WarframeTab = (props: WarframeTabProps) => {
  const tab = useWarframeTab(props);
  return (
    <div className={`${ruled} ${styles.columns}`}>
      <div>
        <Panel variant="part" title="Aura and arcanes">
          <div className={styles.slots}>
            {tab.slots.map((slot) => (
              <SlotColumn key={slot.slot} {...slot} />
            ))}
          </div>
        </Panel>
        <Panel variant="part" title="Archon Shards">
          <div className={styles.shards}>
            {tab.shards.map((slot) => (
              <ShardColumn key={slot.slot} {...slot} />
            ))}
          </div>
        </Panel>
      </div>
      <div className={styles.stats}>
        <Panel variant="part" title="Stats">
          <div className={styles.fields}>
            {tab.stats.map(({ key, ...field }) => (
              <NumberField key={key} {...field} />
            ))}
          </div>
        </Panel>
        <Panel variant="part" title="Set pieces">
          <div className={styles.fields}>
            {tab.sets.map(({ key, ...stepper }) => (
              <Stepper key={key} {...stepper} />
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};
