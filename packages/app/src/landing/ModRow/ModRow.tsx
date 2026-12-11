import type { Module } from '@abacus/data/schema/module';

import { ModCard } from '@/mods/ModCard/ModCard';

import * as styles from './ModRow.css';

export type ModRowProps = {
  /** The build's mods, each at its max rank. */
  readonly mods: readonly Module[];
};

/** A build's mods as the game lists them: collapsed, each whole on hover. */
export const ModRow = ({ mods }: ModRowProps) => (
  <ul className={styles.row} aria-label="The build’s mods">
    {mods.map((mod) => (
      <li key={mod.id} className={styles.item}>
        <ModCard mod={mod} isCollapsible />
      </li>
    ))}
  </ul>
);
