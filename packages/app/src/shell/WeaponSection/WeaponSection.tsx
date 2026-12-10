import type { Library } from '@abacus/data/load/library';
import type { AttackMetrics } from '@abacus/engine';

import { ModCapacity } from '@/mods/ModCapacity/ModCapacity';
import { ModGrid } from '@/mods/ModGrid/ModGrid';
import { ModPicker } from '@/mods/ModPicker/ModPicker';
import { Loading } from '@/ui/Loading/Loading';
import { WeaponCard } from '@/weapons/WeaponCard/WeaponCard';
import { WeaponPicker } from '@/weapons/WeaponPicker/WeaponPicker';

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
};

type Section = ReturnType<typeof useWeaponSection>;

const WeaponColumn = (section: Section) => (
  <div className={styles.weapon}>
    <WeaponPicker
      weapons={section.weapons}
      value={section.weapon.id}
      onChange={section.handleWeapon}
    />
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

/**
 * The capacity the mods use, above the weapon, picked by name, and its stats, and its mods, arcane
 * and exilus in their slots; under them the picker that fills the slot last pressed, or the first
 * empty one.
 */
export const WeaponSection = (props: WeaponSectionProps) => {
  const section = useWeaponSection(props);
  return (
    <section aria-label="Weapon and mods" className={styles.section}>
      <div className={styles.capacity}>
        <ModCapacity
          weapon={section.weapon}
          slots={section.slots}
          exilus={section.exilus}
          arcane={section.arcane}
          forma={0}
        />
      </div>
      <WeaponColumn {...section} />
      <div className={styles.mods}>
        <ModGrid
          weapon={section.weapon}
          slots={section.slots}
          exilus={section.exilus}
          arcane={section.arcane}
          onPress={section.handlePress}
          onDrop={section.handleDrop}
          onRemove={section.handleRemove}
          onMove={section.handleMove}
        />
      </div>
      <div className={styles.picker}>
        <ModPicker
          key={section.kind}
          weapon={section.weapon}
          kind={section.kind}
          modules={section.modules}
          equipped={section.equipped}
          onPick={section.handlePick}
          onEquip={section.handleEquip}
        />
      </div>
    </section>
  );
};
