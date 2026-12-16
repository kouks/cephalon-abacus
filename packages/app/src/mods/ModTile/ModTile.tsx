import { hidden } from '@/ui/Control.css';

import type { Material } from '../cards';
import * as styles from './ModTile.css';

export type ModTileProps = {
  /** The mod's name and its card's material, or none for an empty slot. */
  readonly mod: { readonly name: string; readonly material: Material } | null;
};

/**
 * A mod in a slot, small: its name on its card's material, where eight must fit a card's width,
 * as a featured build's do (ABA-497). An empty slot is a dashed box.
 */
export const ModTile = ({ mod }: ModTileProps) =>
  mod === null ? (
    <span className={styles.empty}>
      <span className={hidden}>Empty</span>
    </span>
  ) : (
    <span className={styles.materials[mod.material]}>
      <span className={styles.name}>{mod.name}</span>
    </span>
  );
