import type { Key } from 'react-aria-components';

import { maxRankOf, pickableOf } from '../pickable';
import type { ArcaneDialogProps } from './ArcaneDialog';

/** The arcanes that fit the weapon and aren't on, by name, and a pick that closes the dialog. */
export const useArcaneDialog = (props: ArcaneDialogProps) => {
  const { weapon, onPick, onOpenChange } = props;
  const arcanes = pickableOf({ ...props, kind: 'arcane', search: '' }).map(({ mod }) => mod);
  return {
    title: `Arcanes for ${weapon.name}`,
    emptyText: `No arcanes fit ${weapon.name}.`,
    arcanes,
    handleAction: (key: Key) => {
      const mod = arcanes.find(({ id }) => id === key);
      if (mod === undefined) return;
      onPick(mod.id, maxRankOf(mod));
      onOpenChange(false);
    },
  };
};
