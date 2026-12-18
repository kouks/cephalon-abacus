import { Button } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';
import * as control from '@/ui/Control.css';
import { Tooltip } from '@/ui/Tooltip/Tooltip';

import type { SumBlock } from '../statSums';
import type { StatRow } from '../weaponText';
import * as styles from './StatValue.css';
import { useStatValue } from './StatValue.hooks';

export type StatValueProps = { readonly row: StatRow };

/** Each block's rows, then its ruled sum; the last comes to the row's value, in the accent. */
const Sums = ({ blocks }: { readonly blocks: readonly SumBlock[] }) => (
  <div className={styles.sums}>
    {blocks.map(({ rows, sum, result }, index) => (
      // Blocks and rows are never moved or taken out of the others, so their places key them.
      <div key={index}>
        {rows.map(({ name, note, amount }, at) => (
          <div key={at} className={styles.row}>
            <span className={styles.name}>
              <DamageText>{name}</DamageText>
              {note !== undefined && (
                <span className={styles.note}>
                  <DamageText>{note}</DamageText>
                </span>
              )}
            </span>
            <span className={styles.amount}>{amount}</span>
          </div>
        ))}
        <div className={styles.sum}>
          <span className={styles.written}>{sum}</span>
          <span className={index === blocks.length - 1 ? styles.result : styles.between}>
            {result}
          </span>
        </div>
      </div>
    ))}
  </div>
);

/**
 * A stat the build changes reads base → modded, one button that opens its sums beside it on hover,
 * keyboard focus or a press (ABA-583); one it doesn't, its value alone.
 */
export const StatValue = ({ row }: StatValueProps) => {
  const { isOpen, handleOpenChange, handlePress, placement } = useStatValue();
  const { label, base, value, isChanged, sums } = row;
  if (!isChanged) return value;
  if (sums === undefined) {
    return (
      <>
        {base}
        <span aria-hidden="true"> → </span>
        <span className={control.hidden}>, modded </span>
        <strong className={styles.modded}>{value}</strong>
      </>
    );
  }
  return (
    <Tooltip
      content={<Sums blocks={sums} />}
      placement={placement}
      isWide
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
    >
      <Button
        className={styles.button}
        onPress={handlePress}
        // Its name holds the text it shows, as WCAG's label in name asks (axe's rule).
        aria-label={`${label}: ${base} → ${value}, where it comes from`}
      >
        {base}
        <span aria-hidden="true"> → </span>
        <strong className={styles.noted}>{value}</strong>
      </Button>
    </Tooltip>
  );
};
