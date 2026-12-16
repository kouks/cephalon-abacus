import { useState } from 'react';

import { LEAST_COMPARED, MOST_COMPARED } from '@/shell/compared';

import type { ComparisonDialogProps } from './ComparisonDialog';

/** Why the builds ticked can't be compared, or nothing where they can. */
const problemOf = (count: number) => {
  if (count < LEAST_COMPARED) return 'Pick two builds or more';
  return count > MOST_COMPARED ? 'Six builds at most' : undefined;
};

/** The builds ticked, as they were each time it opens, and a box for each build. */
export const useComparisonDialog = ({
  builds,
  ticked,
  isOpen,
  onConfirm,
}: ComparisonDialogProps) => {
  const [picked, setPicked] = useState(ticked);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setPicked(ticked);
  }
  const disabledReason = problemOf(picked.length);
  return {
    boxes: builds.map(({ id, label }) => ({
      id,
      label,
      isSelected: picked.includes(id),
      onChange: (isSelected: boolean) => {
        setPicked((all) => (isSelected ? [...all, id] : all.filter((each) => each !== id)));
      },
    })),
    disabledReason,
    handleConfirm: () => {
      // Tab order, so the colours go as the tabs do.
      if (disabledReason === undefined)
        onConfirm(builds.map(({ id }) => id).filter((id) => picked.includes(id)));
    },
  };
};
