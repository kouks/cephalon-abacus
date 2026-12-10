import type { ReactNode } from 'react';

import { Icon } from '@/ui/Icon/Icon';

import { moveBetweenColumns } from '../stepKeys';
import * as styles from './StepColumns.css';
import { useStepColumns } from './StepColumns.hooks';

export type StepColumnsProps = {
  /** Every step of the walk, in order: each opens once the one before it is picked. */
  readonly columns: readonly {
    readonly id: string;
    readonly title: string;
    /** What was picked in it, on its step; absent: the steps after it stay shut. */
    readonly pick?: string;
    readonly content: ReactNode;
  }[];
  /** The last step, beside the walk on a raised ground: the target's setup. Shut without content. */
  readonly aside: { readonly title: string; readonly content?: ReactNode };
};

type StepProps = ReturnType<typeof useStepColumns>['aside'] & { readonly pick?: string };

/** A column's head: its number, its name, what was picked in it, and a chevron on to the next. */
const Step = ({ number, titleId, title, pick, isOpen, hasNext }: StepProps) => (
  <div className={styles.step}>
    <span aria-hidden="true" className={styles.numbers[isOpen ? 'open' : 'shut']}>
      {number}
    </span>
    <h3 id={titleId} className={styles.title}>
      {title}
    </h3>
    {pick !== undefined && <span className={styles.pick}>{pick}</span>}
    {hasNext && (
      <span className={styles.next}>
        <Icon name="chevronRight" />
      </span>
    )}
  </div>
);

/**
 * The steps of a walk, numbered along the top, each over its column, flush and side by side, with
 * the left and right arrows between them. Each keeps its place from the start, so none moves as the
 * next opens, and the aside keeps the last; below 60rem they stack, each under its step.
 */
export const StepColumns = (props: StepColumnsProps) => {
  const { steps, aside, style } = useStepColumns(props);
  return (
    <div className={styles.columns} style={style}>
      {steps.map(({ id, content, ...step }) => (
        <section
          key={id}
          className={styles.column}
          aria-labelledby={step.titleId}
          onKeyDownCapture={moveBetweenColumns}
        >
          <Step {...step} />
          {step.isOpen && content}
        </section>
      ))}
      <section className={styles.aside} aria-labelledby={aside.titleId}>
        <Step {...aside} />
        {aside.isOpen && <div className={styles.setup}>{props.aside.content}</div>}
      </section>
    </div>
  );
};
