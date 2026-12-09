import * as styles from './DensityPreset.css';

export type DensityPresetProps = {
  readonly name: string;
  /** What it is made of: "18 enemies spread out · 3 Eximus · 1 rare". */
  readonly makeUp: string;
  /** How its enemies stand, which its picture shows. */
  readonly layout: styles.Layout;
};

/** A battle group's preset: its picture, name and make-up. Waits for battle groups. */
export const DensityPreset = ({ name, makeUp, layout }: DensityPresetProps) => (
  <div className={styles.preset}>
    <span className={styles.picture[layout]} aria-hidden="true" />
    <span className={styles.name}>{name}</span>
    <span className={styles.makeUp}>{makeUp}</span>
  </div>
);
