import type { ReactNode } from 'react';

import { Button } from '@/ui/Button/Button';
import type { ChipsProps } from '@/ui/Chips/Chips';
import { Chips } from '@/ui/Chips/Chips';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Menu } from '@/ui/Menu/Menu';
import type { Option } from '@/ui/options';
import { Panel } from '@/ui/Panel/Panel';
import { TextField } from '@/ui/TextField/TextField';

import * as styles from './GraphPanel.css';
import { useGraphPanel } from './GraphPanel.hooks';

export type GraphPanelProps = {
  readonly title: string;
  /** What it draws, each removable. */
  readonly series: ChipsProps['items'];
  /** The series it could draw besides. */
  readonly addable: readonly Option[];
  /** The top graph has nowhere to move up to. */
  readonly isFirst?: boolean;
  readonly onRename: (title: string) => void;
  readonly onAddSeries: (id: string) => void;
  readonly onRemoveSeries: (id: string) => void;
  readonly onMoveUp: () => void;
  readonly onRemove: () => void;
  /** The graph. */
  readonly children: ReactNode;
};

/** A graph the player put together: its title, its series to add and remove, and its actions. */
export const GraphPanel = (props: GraphPanelProps) => {
  const { add, actions, rename } = useGraphPanel(props);
  return (
    <Panel
      title={props.title}
      actions={
        <>
          <Menu {...add} />
          <Menu {...actions} />
        </>
      }
    >
      <div className={styles.body}>
        <Chips label="Series" items={props.series} onRemove={props.onRemoveSeries} />
        {props.children}
      </div>
      <Dialog
        title="Rename graph"
        {...rename.dialog}
        actions={<Button {...rename.confirm}>Rename</Button>}
      >
        <TextField label="Title" {...rename.field} />
      </Dialog>
    </Panel>
  );
};
