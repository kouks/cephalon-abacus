import type { Library } from '@abacus/data/load/library';
import type { AttackMetrics } from '@abacus/engine';

import type { Engine } from '@/engine/connectEngine';
import { EvolutionPicker } from '@/incarnon/EvolutionPicker/EvolutionPicker';
import { ArcaneDialog } from '@/mods/ArcaneDialog/ArcaneDialog';
import { ModCapacity } from '@/mods/ModCapacity/ModCapacity';
import { ModGrid } from '@/mods/ModGrid/ModGrid';
import { ModPicker } from '@/mods/ModPicker/ModPicker';
import { RivenDialog } from '@/mods/RivenDialog/RivenDialog';
import { Button } from '@/ui/Button/Button';
import { band } from '@/ui/Band.css';
import { MeleeButton } from '@/melee/MeleeButton/MeleeButton';
import { Loading } from '@/ui/Loading/Loading';
import { ValenceBonus } from '@/weapons/ValenceBonus/ValenceBonus';
import { WeaponCard } from '@/weapons/WeaponCard/WeaponCard';

import type { Build } from '../builds';
import { ImportDialog } from '../ImportDialog/ImportDialog';
import type { Gains } from '../modSlots';
import * as styles from './WeaponSection.css';
import { useWeaponSection } from './WeaponSection.hooks';

export type WeaponSectionProps = {
  readonly library: Library;
  /** Keeps the user's rivens: it loads them, and the library comes back with them. */
  readonly engine: Pick<Engine, 'userFiles'>;
  readonly build: Build;
  /** What the build's tab says: "A · Gram Prime". */
  readonly buildName: string;
  /** The engine's numbers for each firing mode; absent while it works. */
  readonly attacks?: readonly AttackMetrics[];
  /** What each mod adds to burst DPS, by its id. */
  readonly gains: Gains;
  /** Whether the stats and gains are for an older scenario, while the engine works on this one. */
  readonly isStale?: boolean;
  readonly onChange: (build: Build) => void;
  /** The riven manager's, which Add riven's All rivens opens (ABA-494). */
  readonly rivens: { readonly onOpenChange: (isOpen: boolean) => void };
};

type Section = ReturnType<typeof useWeaponSection>;

const WeaponColumn = (section: Section) => (
  <div className={styles.weapon}>
    {section.attacks === undefined ? (
      <Loading label="Working out the weapon’s stats" lines={6} />
    ) : (
      <div className={section.isStale ? styles.staleCard : undefined} aria-busy={section.isStale}>
        <WeaponCard
          weapon={section.weapon}
          attacks={section.attacks}
          attackId={section.attackId}
          onAttackChange={section.handleAttack}
          {...(section.melee !== undefined && { picker: <MeleeButton {...section.melee} /> })}
          {...(section.valence?.value !== undefined && { progenitor: section.valence.value })}
        >
          {section.valence !== undefined && <ValenceBonus {...section.valence} />}
        </WeaponCard>
      </div>
    )}
  </div>
);

/** The picker under the slots, the arcane's dialog, which pressing its slot opens, and the head's. */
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
      inSlot={section.grid.arcane.equipped}
      isOpen={section.isArcaneOpen}
      onOpenChange={section.handleArcaneOpen}
      onPick={section.handleArcane}
      onRemove={section.handleRemoveArcane}
    />
    <RivenDialog
      {...section.riven}
      isOpen={section.isRivenOpen}
      onOpenChange={section.handleRivenOpen}
    />
    <ImportDialog
      {...section.importing}
      isOpen={section.isImportOpen}
      onOpenChange={section.handleImportOpen}
    />
  </>
);

/**
 * The build's weapon and the capacity its mods use, as a head row; under them its firing mode and
 * stats beside its mods, arcane and exilus in their slots, and what goes under them; across the
 * foot the picker that fills the slot last pressed, or the first empty one, and an Incarnon
 * weapon's evolutions, both folded to start. The arcane slot opens a dialog of arcanes instead.
 */
export const WeaponSection = (props: WeaponSectionProps) => {
  const section = useWeaponSection(props);
  return (
    <section aria-label="Weapon and mods" className={`${band} ${styles.section}`}>
      <div className={styles.name}>
        <h2 className={styles.heading}>{section.weapon.name}</h2>
        <span className={styles.kind}>{section.kind}</span>
      </div>
      <div className={styles.capacity}>
        <ModCapacity {...section.grid} forma={section.forma} bonus={section.capacityBonus}>
          <Button size="sm" icon="plus" onPress={section.handleAddRiven}>
            Add riven
          </Button>
          <Button size="sm" icon="upload" onPress={section.handleImport}>
            Import
          </Button>
        </ModCapacity>
      </div>
      <WeaponColumn {...section} />
      <div className={styles.mods}>
        <div className={styles.grid}>
          <ModGrid
            {...section.grid}
            onPress={section.handlePress}
            onDrop={section.handleDrop}
            onRemove={section.handleRemove}
            onMove={section.handleMove}
            onRank={section.handleRank}
            onPolarize={section.handlePolarize}
          />
        </div>
      </div>
      <Pickers {...section} />
      <div className={styles.incarnon}>
        <EvolutionPicker {...section.incarnon} />
      </div>
    </section>
  );
};
