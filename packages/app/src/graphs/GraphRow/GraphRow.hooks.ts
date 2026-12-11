import { useState } from 'react';

import type { GraphRowProps } from './GraphRow';

/** The title being typed, while the rename dialog is open. */
const useRename = ({ title, onRename }: GraphRowProps) => {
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

const SERIES = 'series:';

/** The graph's menu, its series in a submenu, and the rename dialog. */
export const useGraphRow = (props: GraphRowProps) => {
  const { title, series, isFirst = false, isLast = false } = props;
  const rename = useRename(props);
  const handlers: Readonly<Record<string, () => void>> = {
    rename: rename.start,
    up: props.onMoveUp,
    down: props.onMoveDown,
    remove: props.onRemove,
  };
  return {
    menu: {
      trigger: { icon: 'more' as const, label: `Actions for ${title}`, variant: 'ghost' as const },
      items: [
        { id: 'rename', label: 'Rename graph' },
        {
          id: 'series',
          label: 'Series',
          items: series.map(({ id, label, isShown }) => ({
            id: `${SERIES}${id}`,
            label,
            badge: isShown ? 'Shown' : 'Hidden',
          })),
        },
        ...(isFirst ? [] : [{ id: 'up', label: 'Move up' }]),
        ...(isLast ? [] : [{ id: 'down', label: 'Move down' }]),
        { id: 'remove', label: 'Remove graph' },
      ],
      onAction: (id: string) => {
        if (id.startsWith(SERIES)) props.onToggleSeries(id.slice(SERIES.length));
        else handlers[id]?.();
      },
    },
    rename,
  };
};
