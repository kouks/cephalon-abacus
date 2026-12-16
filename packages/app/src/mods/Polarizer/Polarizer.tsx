import type { Polarity } from '@abacus/data/schema/module';
import {
  Button,
  Dialog,
  DialogTrigger,
  Popover,
  ToggleButton,
  ToggleButtonGroup,
} from 'react-aria-components';

import { Icon } from '@/ui/Icon/Icon';

import { cornerButton } from '../Corner.css';
import { PolarityIcon } from '../PolarityIcon/PolarityIcon';
import * as styles from './Polarizer.css';
import { usePolarizer } from './Polarizer.hooks';

export type PolarizerProps = {
  /** The slot's name: "Slot 3", "Exilus". */
  readonly slotLabel: string;
  /** Its polarity now; none where it has none. */
  readonly polarity: Polarity | undefined;
  /** A polarity picked, or `none`, as a Forma would give it. */
  readonly onChange: (polarity: Polarity | 'none') => void;
};

/**
 * A slot's polarity, on its corner: pressed, a row of every polarity Forma gives, and none, opens
 * to its left, and pressing one polarizes the slot.
 */
export const Polarizer = (props: PolarizerProps) => {
  const polarizer = usePolarizer(props);
  return (
    <DialogTrigger {...polarizer.trigger}>
      <Button className={cornerButton} aria-label={polarizer.label}>
        {props.polarity === undefined ? (
          <Icon name="plus" />
        ) : (
          <PolarityIcon polarity={props.polarity} />
        )}
      </Button>
      <Popover placement="left" offset={4} className={styles.popover}>
        <Dialog aria-label={polarizer.dialogLabel} className={styles.dialog}>
          <ToggleButtonGroup {...polarizer.group} className={styles.row}>
            {polarizer.options.map(({ id, name, polarity }) => (
              <ToggleButton key={id} id={id} aria-label={name} className={styles.option}>
                {polarity === undefined ? (
                  <Icon name="close" />
                ) : (
                  <PolarityIcon polarity={polarity} />
                )}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
};
