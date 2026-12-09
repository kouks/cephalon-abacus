import type { Weapon } from '@abacus/data/schema/weapon';

import { ComboBox } from '@/ui/ComboBox/ComboBox';

import { useWeaponPicker } from './WeaponPicker.hooks';

export type WeaponPickerProps = {
  /** The library's weapons and the user's own. */
  readonly weapons: readonly Weapon[];
  readonly value?: string;
  readonly onChange: (weaponId: string) => void;
};

/** A weapon, found by its name or its class, under its slot. The user's own are marked "Yours". */
export const WeaponPicker = (props: WeaponPickerProps) => {
  const { comboBox } = useWeaponPicker(props);
  return <ComboBox {...comboBox} />;
};
