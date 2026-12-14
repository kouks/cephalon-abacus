import { Button } from 'react-aria-components';

import { Icon } from '@/ui/Icon/Icon';

import { MeleeDialog, type MeleeDialogProps } from '../MeleeDialog/MeleeDialog';
import * as styles from './MeleeButton.css';
import { useMeleeButton } from './MeleeButton.hooks';

export type MeleeButtonProps = Omit<MeleeDialogProps, 'isOpen' | 'onOpenChange'>;

/**
 * A melee weapon's setup summed up on one button, in place of a gun's Firing mode (ABA-383): what is
 * swung over the stance, the heavy rule and the starting combo. It opens the Melee dialog.
 */
export const MeleeButton = (props: MeleeButtonProps) => {
  const button = useMeleeButton(props);
  return (
    <>
      <Button
        className={styles.button}
        aria-label={button.label}
        aria-haspopup="dialog"
        onPress={button.handleOpen}
      >
        <span className={styles.lines}>
          <span className={styles.title}>{button.lines.title}</span>
          {/* A space between the lines, so the text read off the button is in its name. */}
          {button.lines.detail !== '' && (
            <>
              {' '}
              <span className={styles.detail}>{button.lines.detail}</span>
            </>
          )}
        </span>
        <span className={styles.chevron}>
          <Icon name="chevronRight" />
        </span>
      </Button>
      <MeleeDialog {...props} isOpen={button.isOpen} onOpenChange={button.handleOpenChange} />
    </>
  );
};
