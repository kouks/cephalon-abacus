import { useState } from 'react';

import { tabLabel } from '@/shell/buildTabs';

import type { WeaponDialogProps } from './WeaponDialog';

/** The weapon picked and the name typed, both empty again each time it opens. */
const useFields = (isOpen: boolean) => {
  const [weaponId, setWeaponId] = useState<string>();
  const [name, setName] = useState('');
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setWeaponId(undefined);
      setName('');
    }
  }
  return { weaponId, setWeaponId, name, setName };
};

/** The fields, the new tab as the header reads it once a weapon is picked, and the button. */
export const useWeaponDialog = ({ isOpen, weapons, place, onPick }: WeaponDialogProps) => {
  const { weaponId, setWeaponId, name, setName } = useFields(isOpen);
  const weapon = weapons.find(({ id }) => id === weaponId);
  return {
    // The picker keeps its own pick: closed, the dialog drops it.
    handleWeapon: setWeaponId,
    name: place === undefined ? undefined : { value: name, onChange: setName },
    detail:
      place === undefined || weapon === undefined
        ? undefined
        : tabLabel({ id: '', name: weapon.name, label: name.trim() }, place),
    disabledReason: weapon === undefined ? 'Pick a weapon' : undefined,
    handleConfirm: () => {
      if (weaponId !== undefined) onPick(weaponId, place === undefined ? '' : name);
    },
  };
};
