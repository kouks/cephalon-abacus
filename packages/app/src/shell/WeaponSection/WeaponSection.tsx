import type { ReactNode } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { AttackMetrics } from '@abacus/engine';

import { ArcaneDialog } from '@/mods/ArcaneDialog/ArcaneDialog';
import { ModCapacity } from '@/mods/ModCapacity/ModCapacity';
import { ModGrid } from '@/mods/ModGrid/ModGrid';
import { ModPicker } from '@/mods/ModPicker/ModPicker';
import { Loading } from '@/ui/Loading/Loading';
import { WeaponCard } from '@/weapons/WeaponCard/WeaponCard';

import type { Build } from '../builds';
import { stale } from '../RunSection/RunSection.css';
import type { Gains } from '../modSlots';
import * as styles from './WeaponSection.css';
import { useWeaponSection } from './WeaponSection.hooks';

export type WeaponSectionProps = {
  readonly library: Library;
  readonly build: Build;
  /** The engine's numbers for each firing mode; absent while it works. */
  readonly attacks?: readonly AttackMetrics[];
  /** What each mod adds to burst DPS, by its id. */
  readonly gains: Gains;
  /** Whether the stats and gains are for an older scenario, while the engine works on this one. */
  readonly isStale?: boolean;
  readonly onChange: (build: Build) => void;
  /** What goes under the mods, beside the weapon's stats, which are taller: the Warframe. */
  readonly children?: ReactNode;
};

type Section = ReturnType<typeof useWeaponSection>;

const WeaponColumn = (section: Section) => (
  <div className={styles.weapon}>
    {section.attacks === undefined ? (
      <Loading label="Working out the weapon’s stats" lines={6} />
    ) : (
      <div className={section.isStale ? stale : undefined} aria-busy={section.isStale}>
        <WeaponCard
          weapon={section.weapon}
          attacks={section.attacks}
          attackId={section.attackId}
          onAttackChange={section.handleAttack}
        />
      </div>
    )}
  </div>
);

/** The picker under the slots, and the arcane's dialog, which pressing its slot opens. */
const Pickers = (section: Section) => (
  <>
    <div className={styles.picker}>
      <ModPicker
        weapon={section.weapon}
        modules={section.modules}
        equipped={section.equipped}
        parts={section.parts}
        onPick={section.handlePick}
        onEquip={section.handleEquip}
        isOpen={section.isPickerOpen}
        onOpenChange={section.handlePickerOpen}
        filter={section.filter}
        onFilterChange={section.handleFilter}
      />
    </div>
    <ArcaneDialog
      weapon={section.weapon}
      modules={section.modules}
      equipped={section.equipped}
      isOpen={section.isArcaneOpen}
      onOpenChange={section.handleArcaneOpen}
      onPick={section.handleArcane}
    />
  </>
);

/**
 * The capacity the mods use, above the build's weapon and its stats, and its mods, arcane
 * and exilus in their slots; under them the picker that fills the slot last pressed, or the first
 * empty one. The arcane slot opens a dialog of arcanes instead.
 */
export const WeaponSection = (props: WeaponSectionProps) => {
  const section = useWeaponSection(props);
  return (
    <section aria-label="Weapon and mods" className={styles.section}>
      <div className={styles.capacity}>
        <ModCapacity {...section.grid} forma={section.forma} />
      </div>
      <WeaponColumn {...section} />
      <div className={styles.mods}>
        <ModGrid
          {...section.grid}
          onPress={section.handlePress}
          onDrop={section.handleDrop}
          onRemove={section.handleRemove}
          onMove={section.handleMove}
          onRank={section.handleRank}
          onPolarize={section.handlePolarize}
        />
        {props.children}
      </div>
      <Pickers {...section} />
    </section>
  );
};
