import { useState } from 'react';

import { LEAST_COMPARED, MOST_COMPARED } from '@/shell/compared';

import type { ComparisonDialogProps } from './ComparisonDialog';

/** Why the builds ticked can't be compared, or nothing where they can. */
const problemOf = (count: number) => {
  if (count < LEAST_COMPARED) return 'Pick two builds or more';
  return count > MOST_COMPARED ? 'Six builds at most' : undefined;
};

/**
 * The builds ticked and the name typed, as they were each time it opens: the name follows the
 * builds ticked, "Felarx vs Braton · Viral", until it is typed in (ABA-488).
 */
const usePicks = ({ builds, ticked, isOpen }: ComparisonDialogProps) => {
  const [picked, setPicked] = useState(ticked);
  const [typed, setTyped] = useState<string>();
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setPicked(ticked);
      setTyped(undefined);
    }
  }
  // Tab order, so the colours go as the tabs do.
  const inOrder = builds.filter(({ id }) => picked.includes(id));
  const name = typed ?? inOrder.map((build) => build.name).join(' vs ');
  return { picked, setPicked, ids: inOrder.map(({ id }) => id), name, setTyped };
};

/** The builds ticked, a box for each build, and the name where it takes one. */
export const useComparisonDialog = (props: ComparisonDialogProps) => {
  const { picked, setPicked, ids, name, setTyped } = usePicks(props);
  const disabledReason = problemOf(picked.length);
  return {
    boxes: props.builds.map(({ id, label }) => ({
      id,
      label,
      isSelected: picked.includes(id),
      onChange: (isSelected: boolean) => {
        setPicked((all) => (isSelected ? [...all, id] : all.filter((each) => each !== id)));
      },
    })),
    name: props.hasName === true ? { value: name, onChange: setTyped } : undefined,
    disabledReason,
    handleConfirm: () => {
      if (disabledReason === undefined) props.onConfirm(ids, props.hasName === true ? name : '');
    },
  };
};
