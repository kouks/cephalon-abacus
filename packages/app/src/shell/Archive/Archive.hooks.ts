import { useEffect, useId, useRef, useState } from 'react';

import type { ArchiveProps } from './Archive';

type Archived = ArchiveProps['builds'][number];

/**
 * Where a row went and focus went with it, to the body, the row in its place takes focus, or the
 * last: a row restored or deleted (ABA-501). Leaving the archive empty, it closes; the tabs see to it.
 */
const useFocusKept = (ids: readonly string[]) => {
  const ref = useRef<HTMLDivElement>(null);
  const key = ids.join(' ');
  const before = useRef(key);
  useEffect(() => {
    const now = key.split(' ');
    const gone = before.current.split(' ').findIndex((id) => !now.includes(id));
    before.current = key;
    if (gone < 0 || document.activeElement !== document.body) return;
    const names = ref.current?.querySelectorAll<HTMLElement>('[data-name]') ?? [];
    names[Math.min(gone, names.length - 1)]?.focus();
  }, [key]);
  return ref;
};

/** Whether it is open, and each kind's rows: opening one closes it, restoring one leaves it open. */
export const useArchive = ({ builds, comparisons, onOpen, onRestore, onDelete }: ArchiveProps) => {
  const [isOpen, setOpen] = useState(false);
  const id = useId();
  const ref = useFocusKept([...builds, ...comparisons].map((each) => each.id));
  const rowsOf = (items: readonly Archived[]) =>
    items.map((item) => ({
      ...item,
      handleOpen: () => {
        setOpen(false);
        onOpen(item.id);
      },
      handleRestore: () => {
        onRestore(item.id);
      },
      handleDelete: () => {
        onDelete(item.id);
      },
    }));
  const sections = [
    { id: `${id}-builds`, title: 'Builds', rows: rowsOf(builds) },
    { id: `${id}-comparisons`, title: 'Comparisons', rows: rowsOf(comparisons) },
  ];
  return { isOpen, setOpen, ref, sections: sections.filter(({ rows }) => rows.length > 0) };
};
