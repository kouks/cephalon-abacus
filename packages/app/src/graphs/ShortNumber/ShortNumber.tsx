import * as styles from './ShortNumber.css';

export type ShortNumberProps = { readonly children: string };

/** A number's digits, then the magnitude a short number ends in: K, M, B or T. */
const MAGNITUDE = /^(.*\d)([KMBT])$/;

/** A short number with its magnitude muted, so the B of 2.686B doesn't read as an 8. */
export const ShortNumber = ({ children }: ShortNumberProps) => {
  const [, digits, magnitude] = MAGNITUDE.exec(children) ?? [];
  if (digits === undefined || magnitude === undefined) return children;
  return (
    <>
      {digits}
      <span className={styles.magnitude}>{magnitude}</span>
    </>
  );
};
