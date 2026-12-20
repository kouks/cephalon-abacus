import type { ArcaneMark } from '../arcaneGives';
import * as styles from './GivesMark.css';

export type GivesMarkProps = {
  readonly mark: ArcaneMark;
  /** In pixels: its width and height. */
  readonly size: number;
  readonly strokeWidth: number;
};

/** Our own drawings, from the design on the canvas (ABA-237): a burst, a spark, chevrons, two strokes. */
const MARKS: Readonly<Record<ArcaneMark, string>> = {
  damage:
    'M12 2.5v4.5M12 17v4.5M2.5 12H7M17 12h4.5M5.3 5.3l3 3M15.7 15.7l3 3M5.3 18.7l3-3M15.7 8.3l3-3',
  crit: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',
  speed: 'M3.5 6l6 6-6 6M10 6l6 6-6 6M16.5 6l6 6-6 6',
  extra: 'M6 20.5L12.5 3.5M12.5 20.5L19 3.5',
};

/** The mark of what an arcane gives, in its text's colour: what holds it says it in words. */
export const GivesMark = ({ mark, size, strokeWidth }: GivesMarkProps) => (
  <svg
    className={styles.mark}
    width={size}
    height={size}
    strokeWidth={strokeWidth}
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d={MARKS[mark]} />
    {mark === 'damage' && <path className={styles.core} d="M12 9.3l2.7 2.7-2.7 2.7L9.3 12z" />}
  </svg>
);
