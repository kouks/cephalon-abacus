import type { ReactNode } from 'react';
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components';

import { Button } from '../Button/Button';
import * as styles from './Dialog.css';

export type DialogProps = {
  readonly title: string;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  readonly children: ReactNode;
  /** The buttons at its foot: the one that finishes it last. */
  readonly actions?: ReactNode;
  readonly size?: 'md' | 'lg' | 'xl';
  /** Its body edge to edge, with no padding, for what draws its own: the target dialog's columns. */
  readonly isFlush?: boolean;
};

/**
 * A task on top of the screen. Focus moves into it and stays there; Escape, the close button or a
 * click outside closes it, and focus goes back to what opened it.
 */
export const Dialog = ({
  title,
  isOpen,
  onOpenChange,
  children,
  actions,
  size = 'md',
  isFlush = false,
}: DialogProps) => (
  <ModalOverlay
    className={styles.overlay}
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    isDismissable
  >
    <Modal className={styles.modals[size]}>
      <AriaDialog className={styles.dialog}>
        {({ close }) => (
          <>
            <header className={styles.header}>
              <Heading slot="title" className={styles.title}>
                {title}
              </Heading>
              <Button icon="close" label="Close" variant="ghost" onPress={close} />
            </header>
            <div className={isFlush ? styles.flush : styles.body}>{children}</div>
            {actions !== undefined && <footer className={styles.footer}>{actions}</footer>}
          </>
        )}
      </AriaDialog>
    </Modal>
  </ModalOverlay>
);
