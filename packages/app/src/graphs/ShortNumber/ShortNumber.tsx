import * as styles from './ShortNumber.css';

export type ShortNumberProps = { readonly children: string };

/** The magnitude a short number ends in, K, M, B or T, right after its digits. */
const MAGNITUDE = /(?<=\d)([KMBT])\b/;

/**
 * Text with each short number's magnitude muted, so the B of 2.686B doesn't read as an 8:
 * "12.35M direct, 58K DoT" as well as "2.686B".
 */
export const ShortNumber = ({ children }: ShortNumberProps) =>
  children.split(MAGNITUDE).map((part, index) =>
    // The split keeps each magnitude it cuts at, at the odd places.
    index % 2 === 1 ? (
      <span key={String(index)} className={styles.magnitude}>
        {part}
      </span>
    ) : (
      part
    ),
  );
