import * as styles from './Icon.css';

const PATHS = {
  /** A box with its lid: what is put away. */
  archive: 'M4 5h16v4H4zM5 9v10h14V9M10 13h4',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  /** A bin, its lid and handle over its tapered body: the riven board's, from a 16 grid. */
  bin: 'M4.5 6.75h15M9.75 6.75V4.5h4.5v2.25M6.75 6.75l.75 12.75h9l.75-12.75',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  chevronDown: 'M6 9l6 6 6-6',
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  close: 'M6 6l12 12M18 6L6 18',
  /** One sheet over another: a copy. */
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  grip: 'M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01',
  minus: 'M5 12h14',
  more: 'M12 6v.01M12 12v.01M12 18v.01',
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  plus: 'M12 5v14M5 12h14',
  reset: 'M5 12a7 7 0 1 0 2.05-4.95M5 4.5v3.5h3.5',
  /** The archive's box, an arrow rising out of it: what comes back. */
  restore: 'M4 5h16v4H4zM5 9v10h14V9M12 17v-5.5M9.5 14l2.5-2.5 2.5 2.5',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  /** A quarter of a circle, which a spinning parent turns. */
  spinner: 'M12 4a8 8 0 0 1 8 8',
  /** Two arrows, one each way: one thing for another. */
  swap: 'M5 8h14M15 4l4 4-4 4M19 16H5M9 12l-4 4 4 4',
  upload: 'M12 16V4M7 9l5-5 5 5M5 20h14',
  warning: 'M12 4l9 16H3zM12 10v4M12 17v.01',
} as const;

export type IconProps = { readonly name: keyof typeof PATHS };

/** A line icon in the current text colour. It is decoration: what it means is said in text. */
export const Icon = ({ name }: IconProps) => (
  <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);
