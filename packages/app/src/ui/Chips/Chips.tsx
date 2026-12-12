import { Button, Label, Tag, TagGroup, TagList } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';

import * as control from '../Control.css';
import { Icon } from '../Icon/Icon';
import * as styles from './Chips.css';
import { useChips } from './Chips.hooks';

export type ChipsProps = {
  /** What they are: "Buffs", "Series", "Statuses on the enemy". */
  readonly label: string;
  readonly items: readonly {
    readonly id: string;
    readonly label: string;
    /** A series' theme colour; a status's name has its mark. */
    readonly color?: string;
  }[];
  readonly onRemove: (id: string) => void;
};

/** Things that are on, each removable with its button, or with Delete once focused. */
export const Chips = (props: ChipsProps) => {
  const { handleRemove } = useChips(props);
  return (
    <TagGroup className={styles.group} onRemove={handleRemove}>
      <Label className={control.label}>{props.label}</Label>
      <TagList className={styles.list}>
        {props.items.map((item) => (
          <Tag key={item.id} id={item.id} textValue={item.label} className={styles.chip}>
            {item.color !== undefined && (
              <span className={styles.swatch} style={{ background: item.color }} />
            )}
            <DamageText>{item.label}</DamageText>
            <Button slot="remove" className={styles.remove}>
              <Icon name="close" />
            </Button>
          </Tag>
        ))}
      </TagList>
    </TagGroup>
  );
};
