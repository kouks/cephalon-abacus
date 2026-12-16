import { useId, useState } from 'react';

import { comparisonLabel } from '@/shell/buildTabs';
import { LEAST_COMPARED, MOST_COMPARED } from '@/shell/compared';

import type { ComparisonDialogProps } from './ComparisonDialog';

const FULL = 'Six builds at most';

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

/** The builds ticked, a box for each build, the rest waiting at six, and the name if it takes one. */
export const useComparisonDialog = (props: ComparisonDialogProps) => {
  const { picked, setPicked, ids, name, setTyped } = usePicks(props);
  const isFull = picked.length >= MOST_COMPARED;
  const disabledReason = picked.length < LEAST_COMPARED ? 'Pick two builds or more' : undefined;
  const { place } = props;
  return {
    groupId: useId(),
    boxes: props.builds.map(({ id, label }) => ({
      id,
      label,
      isSelected: picked.includes(id),
      ...(isFull && !picked.includes(id) && { disabledReason: FULL }),
      onChange: (isSelected: boolean) => {
        setPicked((all) => (isSelected ? [...all, id] : all.filter((each) => each !== id)));
      },
    })),
    isFull,
    fullReason: FULL,
    name: place === undefined ? undefined : { value: name, onChange: setTyped },
    detail: place === undefined ? undefined : comparisonLabel({ label: name.trim() }, place),
    disabledReason,
    handleConfirm: () => {
      if (disabledReason === undefined) props.onConfirm(ids, place === undefined ? '' : name);
    },
  };
};
