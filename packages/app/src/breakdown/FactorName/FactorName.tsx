import { Button } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';
import { Tooltip } from '@/ui/Tooltip/Tooltip';

import * as styles from './FactorName.css';
import { useFactorName } from './FactorName.hooks';

export type FactorNameProps = {
  /** "Multishot". */
  readonly name: string;
  /** What made it, one source a line: "Primed Chilling Grasp +165%", or the chain's own words. */
  readonly from: readonly string[];
};

/** A factor's name, which lists what made it on hover, keyboard focus or a tap. */
export const FactorName = ({ name, from }: FactorNameProps) => {
  const { isOpen, handleOpenChange, handlePress } = useFactorName();
  if (from.length === 0) return name;
  return (
    <Tooltip
      content={
        <ul className={styles.list}>
          {from.map((line) => (
            <li key={line}>
              <DamageText>{line}</DamageText>
            </li>
          ))}
        </ul>
      }
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
    >
      <Button className={styles.name} onPress={handlePress}>
        {name}
      </Button>
    </Tooltip>
  );
};
