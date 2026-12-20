import { DamageText } from '@/damage/DamageText/DamageText';
import type { AttackWords } from '@/format/attackWords';
import type { shotSummaryOf } from '@/sample/shotSummary';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Icon } from '@/ui/Icon/Icon';

import { PelletTable, type PelletTableProps } from '../PelletTable/PelletTable';
import { ShotBreakdown, type ShotBreakdownProps } from '../ShotBreakdown/ShotBreakdown';
import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';
import * as styles from './ShotPanel.css';
import { useShotPanel } from './ShotPanel.hooks';

/** The shot before or after: its name, or why there is none. */
type Step = {
  readonly label: string;
  readonly onPress?: () => void;
  readonly disabledReason?: string;
};

export type ShotPanelProps = {
  /** "Shot 12", or a melee weapon's "Swing 12". */
  readonly title: string;
  /** The weapon's words for its shots and pellets: a melee weapon's swings and hits (ABA-384). */
  readonly words: AttackWords;
  /** "At 9.71 s · magazine 3". */
  readonly where: string;
  /** "1 of 3 in this bar", where its bar holds more than one shot (ABA-308). */
  readonly place?: string;
  readonly previous: Step;
  readonly next: Step;
  readonly onClose: () => void;
  readonly pellets: PelletTableProps['pellets'];
  readonly summary: ReturnType<typeof shotSummaryOf>;
  /** Every factor of the shot, a press further. */
  readonly breakdown: ShotBreakdownProps;
};

type Panel = ReturnType<typeof useShotPanel>;

/** Its parts as one bar, and a legend of each with what it dealt. */
const Parts = ({ parts }: { readonly parts: Panel['summary']['types'] }) => (
  <div className={styles.parts}>
    <div className={styles.bar} aria-hidden>
      {parts.map(({ id, value, color }) => (
        <span key={id} style={{ width: `${String(value * 100)}%`, background: color }} />
      ))}
    </div>
    <ul className={styles.legend}>
      {parts.map(({ id, label, color, amount }) => (
        <li key={id}>
          <span className={styles.swatch} style={{ background: color }} aria-hidden />
          <DamageText>{label}</DamageText>{' '}
          <span className={styles.amount}>
            <ShortNumber>{amount}</ShortNumber>
          </span>
        </li>
      ))}
    </ul>
  </div>
);

/** The shot in all: its damage, by crit tier and by type, the DoTs it set off, and its every factor. */
const Summary = ({ panel: { summary, ...panel } }: { readonly panel: Panel }) => (
  <div className={styles.summary}>
    <p className={styles.total}>
      <strong>
        <ShortNumber>{summary.total}</ShortNumber>
      </strong>{' '}
      {summary.words}
    </p>
    {summary.tiers.length > 0 && <Parts parts={summary.tiers} />}
    <Parts parts={summary.types} />
    {summary.dots.length > 0 && (
      <ul className={styles.dots} aria-label="DoTs it set off">
        {summary.dots.map(({ id, label, detail }) => (
          <li key={id}>
            <DamageText>{label}</DamageText>{' '}
            <span className={styles.detail}>
              · <ShortNumber>{detail}</ShortNumber>
            </span>
          </li>
        ))}
      </ul>
    )}
    <span>
      <Button variant="secondary" onPress={panel.handleOpen}>
        {panel.factorsLabel}
        <Icon name="chevronRight" />
      </Button>
    </span>
  </div>
);

/** The shots either side, named, for the dialog's header. */
const Steps = ({ props, panel }: { readonly props: ShotPanelProps; readonly panel: Panel }) => (
  <>
    <Button variant="secondary" size="sm" {...panel.previous}>
      <Icon name="chevronLeft" />
      {props.previous.label}
    </Button>
    <Button variant="secondary" size="sm" {...panel.next}>
      {props.next.label}
      <Icon name="chevronRight" />
    </Button>
  </>
);

/**
 * A shot opened from its bar: its name, time and magazine, its place in the bar, the shots either side and a close
 * button; its pellets as columns; what it dealt in all; and every factor of it in a dialog.
 */
export const ShotPanel = (props: ShotPanelProps) => {
  const panel = useShotPanel(props);
  return (
    <section className={styles.panel} aria-labelledby={panel.headingId}>
      <div className={styles.label}>
        <div className={styles.head}>
          <h3 id={panel.headingId} className={styles.title}>
            {props.title}
          </h3>
          <Button icon="close" label={panel.closeLabel} variant="ghost" onPress={props.onClose} />
        </div>
        <p className={styles.where}>{props.where}</p>
        {props.place !== undefined && <p className={styles.where}>{props.place}</p>}
        <div className={styles.steps}>
          <Button icon="chevronLeft" variant="secondary" {...props.previous} />
          <Button icon="chevronRight" variant="secondary" {...props.next} />
        </div>
      </div>
      <div className={styles.body}>
        <div className={styles.pellets}>
          <PelletTable pellets={props.pellets} label={panel.pelletsLabel} words={props.words} />
        </div>
        <Summary panel={panel} />
      </div>
      <Dialog
        title={props.title}
        detail={props.where}
        tools={<Steps props={props} panel={panel} />}
        size="xl"
        isFlush
        {...panel.dialog}
      >
        <ShotBreakdown {...props.breakdown} />
      </Dialog>
    </section>
  );
};
