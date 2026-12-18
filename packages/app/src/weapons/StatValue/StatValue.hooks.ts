import { useState } from 'react';

/** Below it the mods sit under the weapon (WeaponSection's NARROW): no side to open on. */
const STACKED = 'screen and (max-width: 80rem)';

// jsdom has none: there, as on a wide screen, it isn't.
const isStacked = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(STACKED).matches;

/**
 * Its sums open on a press too, since a phone has no hover (as FactorName's list): beside the row on
 * the mods' side, or under it, flush with its end, where the mods sit under the weapon.
 */
export const useStatValue = () => {
  const [isOpen, setOpen] = useState(false);
  return {
    isOpen,
    handleOpenChange: setOpen,
    handlePress: () => setOpen(true),
    placement: isStacked() ? ('bottom end' as const) : ('end top' as const),
  };
};
