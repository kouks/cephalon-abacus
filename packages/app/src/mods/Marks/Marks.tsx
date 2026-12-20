import * as styles from './Marks.css';

export type MarksProps = {
  /** One for each mark, whether it is filled. */
  readonly marks: readonly boolean[];
  readonly label: string;
  /** A set's pieces, a rank in a mod card's foot, or a rank under an arcane's hexagon. */
  readonly kind: 'set' | 'rank' | 'arcane';
};

/** Small diamonds, some filled: a mod's rank, or how many of its set are worn. */
export const Marks = ({ marks, label, kind }: MarksProps) => (
  <span className={styles.rows[kind]} role="img" aria-label={label}>
    {marks.map((isOn, index) => (
      <span
        key={index}
        className={styles.marks[kind === 'set' ? 'dot' : 'pip']}
        data-on={isOn || undefined}
      />
    ))}
  </span>
);
