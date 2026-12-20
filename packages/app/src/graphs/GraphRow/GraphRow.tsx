import type { ReactNode } from 'react';

import { DamageText } from '@/damage/DamageText/DamageText';
import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Menu } from '@/ui/Menu/Menu';
import { TextField } from '@/ui/TextField/TextField';

import type { Mark } from '../events';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import { ShortNumber } from '../ShortNumber/ShortNumber';
import * as styles from './GraphRow.css';
import { useGraphRow } from './GraphRow.hooks';

export type GraphRowProps = {
  readonly title: string;
  /** Each part of its bars and each line, with what it dealt in the window, or was at its end. */
  readonly legend: readonly {
    readonly id: string;
    readonly label: string;
    readonly value: string;
    /** A theme colour. */
    readonly color: string;
    /** DoT has no swatch, as its status's mark names it. */
    readonly kind: 'bar' | 'dot' | 'line' | 'dashed';
  }[];
  /** The bars' scale, top to 0; none without bars. */
  readonly scale: readonly string[];
  /** The lines' scale, top to 0; none without lines. */
  readonly side: readonly string[];
  /** Every series the run has, each it shows marked. */
  readonly series: readonly {
    readonly id: string;
    readonly label: string;
    readonly isShown: boolean;
  }[];
  /** The top graph has nowhere to move up to, the bottom one nowhere down. */
  readonly isFirst?: boolean;
  readonly isLast?: boolean;
  readonly onRename: (title: string) => void;
  readonly onToggleSeries: (id: string) => void;
  readonly onMoveUp: () => void;
  readonly onMoveDown: () => void;
  readonly onRemove: () => void;
  /** Where the plot starts, if not at the run's start: a window's. */
  readonly start?: number;
  /** The fight's length in seconds, or the window's end. */
  readonly end: number;
  readonly marks?: readonly Mark[];
  /** Its bars and lines. */
  readonly children: ReactNode;
};

/** A scale's values, top to bottom. */
const Ticks = ({ values }: { readonly values: readonly string[] }) => (
  <div className={styles.ticks} aria-hidden>
    {values.map((value, index) => (
      <span key={String(index)}>
        <ShortNumber>{value}</ShortNumber>
      </span>
    ))}
  </div>
);

type LabelProps = Pick<GraphRowProps, 'title' | 'legend' | 'scale'> & {
  readonly menu: ReturnType<typeof useGraphRow>['menu'];
};

/** Its title and menu over its legend, and the bars' scale against the plot. */
const Label = ({ title, legend, scale, menu }: LabelProps) => (
  <div className={styles.label}>
    <div className={styles.main}>
      <div className={styles.head}>
        <h3 className={subhead}>{title}</h3>
        <Menu {...menu} />
      </div>
      <ul className={styles.legend} aria-label={`${title} in the window`}>
        {legend.map(({ id, label, value, color, kind }) => (
          <li key={id} className={styles.key}>
            {kind !== 'dot' && (
              <span className={styles.swatch[kind]} style={{ color }} aria-hidden />
            )}
            <span className={styles.name}>
              <DamageText>{label}</DamageText>
            </span>
            <span className={styles.value}>
              <ShortNumber>{value}</ShortNumber>
            </span>
          </li>
        ))}
      </ul>
    </div>
    <Ticks values={scale} />
  </div>
);

/**
 * A graph the player put together, as a row of the stack: its title and menu, a legend of what it
 * shows in the window, its bars' scale beside the plot and its lines' at the end.
 */
export const GraphRow = (props: GraphRowProps) => {
  const { menu, rename } = useGraphRow(props);
  return (
    <>
      <div data-tutorial="graph">
        <PlotFrame
          {...(props.start !== undefined && { start: props.start })}
          end={props.end}
          {...(props.marks !== undefined && { marks: props.marks })}
          label={
            <Label title={props.title} legend={props.legend} scale={props.scale} menu={menu} />
          }
          side={<Ticks values={props.side} />}
        >
          {props.children}
        </PlotFrame>
      </div>
      <Dialog
        title="Rename graph"
        {...rename.dialog}
        actions={<Button {...rename.confirm}>Rename</Button>}
      >
        <TextField label="Title" {...rename.field} />
      </Dialog>
    </>
  );
};
