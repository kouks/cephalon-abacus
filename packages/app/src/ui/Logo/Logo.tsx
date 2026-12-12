import * as styles from './Logo.css';

/** The sliced A's slices on a 64 grid, top to bottom, the slipped one apart (the Logo-N5 board). */
const SLICES = [
  'M32 5L38 15.4L26 15.4Z',
  'M23.97 18.9L40.03 18.9L46.03 29.3L17.97 29.3Z',
  'M7.98 46.6L29 46.6L23 57L1.98 57Z',
  'M56.02 46.6L35 46.6L41 57L62.02 57Z',
];

export type LogoProps = {
  /** Its width and height in pixels. */
  readonly size: number;
};

/** The app's mark, the sliced A, beside its name, which names it to screen readers. */
export const Logo = ({ size }: LogoProps) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className={styles.logo}>
    {SLICES.map((d) => (
      <path key={d} d={d} className={styles.slice} />
    ))}
    <path d="M20.95 32.8L53.05 32.8L59 43.1L15 43.1Z" className={styles.slipped} />
  </svg>
);
