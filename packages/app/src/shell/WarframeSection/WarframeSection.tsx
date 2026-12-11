import type { Library } from '@abacus/data/load/library';

import { ModCard } from '@/mods/ModCard/ModCard';
import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { Select } from '@/ui/Select/Select';
import * as fold from '@/ui/Fold.css';

import type { Build } from '../builds';
import type { Gains } from '../modSlots';
import * as styles from './WarframeSection.css';
import { useWarframeSection } from './WarframeSection.hooks';

export type WarframeSectionProps = {
  readonly library: Library;
  readonly build: Build;
  /** What each module adds to burst DPS, by its id. */
  readonly gains: Gains;
  readonly onChange: (build: Build) => void;
};

type Slot = ReturnType<typeof useWarframeSection>['slots'][number];

const SlotColumn = (slot: Slot) => {
  const { label, options, value, equipped, onChange, onRankChange } = slot;
  return (
    <div className={styles.slot}>
      <Select label={label} options={options} value={value} onChange={onChange} />
      {equipped === undefined ? (
        <div className={styles.empty}>{slot.emptyLabel}</div>
      ) : (
        // A right-click empties it, as on a mod slot; its Select's None does by keyboard.
        <div className={styles.card} onContextMenu={slot.handleContextMenu}>
          <ModCard {...equipped} isCollapsible onRankChange={onRankChange} />
        </div>
      )}
    </div>
  );
};

/**
 * The build's Warframe, as far as it reaches the weapon: its aura and two Warframe arcanes, picked
 * by name, each card with its rank and gain under its slot's Select, lined up with the mod slots
 * above, and emptied by a right-click or None. A button folds it to a line that sums it up.
 */
export const WarframeSection = (props: WarframeSectionProps) => {
  const section = useWarframeSection(props);
  return (
    <section aria-labelledby={section.headingId} className={styles.section}>
      <div className={`${fold.head} ${styles.head}`}>
        <Button
          variant="ghost"
          icon={section.isOpen ? 'chevronDown' : 'chevronRight'}
          label={section.toggleLabel}
          isExpanded={section.isOpen}
          onPress={section.handleToggle}
        />
        <h3 id={section.headingId} className={subhead}>
          Warframe
        </h3>
        {!section.isOpen && <span className={fold.summary}>{section.summary}</span>}
      </div>
      {section.isOpen && (
        <div className={styles.body}>
          <div className={styles.slots}>
            {section.slots.map((slot) => (
              <SlotColumn key={slot.slot} {...slot} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
