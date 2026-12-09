import { useState } from 'react';

import type { GraphPanelProps } from './GraphPanel';

/** The title being typed, while the rename dialog is open. */
const useRename = ({ title, onRename }: GraphPanelProps) => {
  const [typed, setTyped] = useState<string>();
  const name = typed?.trim() ?? '';
  return {
    start: () => {
      setTyped(title);
    },
    dialog: {
      isOpen: typed !== undefined,
      onOpenChange: (isOpen: boolean) => {
        if (!isOpen) setTyped(undefined);
      },
    },
    field: { value: typed ?? '', onChange: setTyped },
    confirm:
      name === ''
        ? { disabledReason: 'A graph needs a title' }
        : {
            onPress: () => {
              onRename(name);
              setTyped(undefined);
            },
          },
  };
};

/** The menus that add a series and act on the graph, and the rename dialog. */
export const useGraphPanel = (props: GraphPanelProps) => {
  const { title, addable, isFirst = false, onAddSeries, onMoveUp, onRemove } = props;
  const rename = useRename(props);
  const handlers: Readonly<Record<string, () => void>> = {
    rename: rename.start,
    up: onMoveUp,
    remove: onRemove,
  };
  return {
    add: {
      trigger: {
        icon: 'plus' as const,
        children: 'Series',
        ...(addable.length === 0 && { disabledReason: 'Every series is on this graph' }),
      },
      items: addable,
      onAction: onAddSeries,
    },
    actions: {
      trigger: { icon: 'chevronDown' as const, label: `Actions for ${title}` },
      items: [
        { id: 'rename', label: 'Rename graph' },
        ...(isFirst ? [] : [{ id: 'up', label: 'Move graph up' }]),
        { id: 'remove', label: 'Remove graph' },
      ],
      onAction: (id: string) => handlers[id]?.(),
    },
    rename,
  };
};
