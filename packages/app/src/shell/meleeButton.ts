import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { MELEE_HEADSHOTS, slottedOf } from '@/melee/meleeSetup';
import { STANCE_CAPACITY } from '@/mods/capacity';

import type { WeaponSectionProps } from './WeaponSection/WeaponSection';

/** Whether a module on the build turns Tennokai on: a Tennokai mod (ABA-428). */
const hasTennokaiOn = ({ modules }: Scenario['build'], library: Library) =>
  modules.some(({ moduleId }) =>
    library.modules.get(moduleId)?.effects.some(({ bucket }) => bucket === 'tennokai.enabled'),
  );

/**
 * A melee weapon's Melee button, in place of its Firing mode Select, once its firing modes are known
 * (ABA-383), and the capacity its stance adds: 10 for a named stance. A gun has neither.
 */
export const meleePartsOf = (props: WeaponSectionProps, weapon: Weapon) => {
  const { build, attacks, onChange } = props;
  if (weapon.melee === undefined) return { capacityBonus: 0, melee: undefined };
  const stances = [...props.library.stances.values()];
  const isSlotted = slottedOf(build.build, { weapon, stances }) !== undefined;
  const melee = attacks && {
    build: build.build,
    headshots: build.headshots ?? MELEE_HEADSHOTS,
    context: {
      weapon,
      modes: attacks,
      stances,
      hasTennokai: hasTennokaiOn(build.build, props.library),
    },
    buildName: props.buildName,
    onChange: (next: Scenario['build']) => {
      onChange({ ...build, build: next });
    },
    onHeadshotsChange: (headshots: number) => {
      onChange({ ...build, headshots });
    },
  };
  return { capacityBonus: isSlotted ? STANCE_CAPACITY : 0, melee };
};
