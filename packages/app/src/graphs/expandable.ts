/** A row that may open to its parts. */
type Expandable<R> = { readonly id: string; readonly children?: readonly R[] };

/** A row as shown: how deep it sits, whether it is open, and what opens or shuts it, where it has parts. */
export type Line<R> = {
  readonly row: R;
  readonly depth: number;
  readonly isExpanded: boolean;
  readonly handleToggle?: () => void;
};

/** The set with the id in it if it wasn't, and out of it if it was. */
export const toggled = (ids: ReadonlySet<string>, id: string): ReadonlySet<string> => {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  return next;
};

/** The rows in order, each open one's parts under it. */
export const linesOf = <R extends Expandable<R>>(
  rows: readonly R[],
  {
    expanded,
    toggle,
  }: { readonly expanded: ReadonlySet<string>; readonly toggle: (id: string) => void },
  depth = 0,
): readonly Line<R>[] =>
  rows.flatMap((row) => {
    const isExpanded = expanded.has(row.id);
    if (row.children === undefined || row.children.length === 0)
      return [{ row, depth, isExpanded }];
    const parts = isExpanded ? linesOf(row.children, { expanded, toggle }, depth + 1) : [];
    return [{ row, depth, isExpanded, handleToggle: () => toggle(row.id) }, ...parts];
  });
