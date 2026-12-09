import type { ComboBoxProps } from '@/ui/ComboBox/ComboBox';
import { defined } from '@/ui/props';

import { weaponOptionsOf } from '../weaponText';
import type { WeaponPickerProps } from './WeaponPicker';

/** The ComboBox it is: every weapon as an option. */
export const useWeaponPicker = ({ weapons, value, onChange }: WeaponPickerProps) => ({
  comboBox: {
    label: 'Weapon',
    placeholder: 'Name or class: Soma, shotgun',
    options: weaponOptionsOf(weapons),
    onChange,
    ...defined({ value }),
  } satisfies ComboBoxProps,
});
