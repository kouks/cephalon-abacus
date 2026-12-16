import type { ReactNode } from 'react';
import {
  Dialog,
  Heading,
  Modal,
  ModalOverlay,
  type ModalOverlayProps,
} from 'react-aria-components';

import { Button } from '../Button/Button';
import * as styles from '../Dialog/Dialog.css';
import { defined } from '../props';
import { useAlertDialog } from './AlertDialog.hooks';

export type AlertDialogProps = {
  /** A question: "Replace this build?" */
  readonly title: string;
  /** What happens if it is confirmed. */
  readonly children: ReactNode;
  /** A verb that says exactly what happens: "Replace build". */
  readonly confirmLabel: string;
  readonly onConfirm: () => void;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** It can't be undone: the confirm button is red. */
  readonly isDestructive?: boolean;
  /** Where focus goes as it closes, where what it came from went with what it did (ABA-501). */
  readonly restoreFocus?: ModalOverlayProps['restoreFocus'];
};

/** A question that must be answered: only Cancel, Escape or the confirm button close it. */
export const AlertDialog = (props: AlertDialogProps) => {
  const { handleConfirm, handleCancel, confirmVariant } = useAlertDialog(props);
  const { title, children, confirmLabel, isOpen, onOpenChange, restoreFocus } = props;
  return (
    <ModalOverlay
      className={styles.overlay}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      {...defined({ restoreFocus })}
    >
      <Modal className={styles.modals.md}>
        <Dialog role="alertdialog" className={styles.dialog}>
          <>
            <header className={styles.header}>
              <Heading slot="title" className={styles.title}>
                {title}
              </Heading>
            </header>
            <div className={styles.body}>{children}</div>
            <footer className={styles.footer}>
              <Button onPress={handleCancel} autoFocus>
                Cancel
              </Button>
              <Button variant={confirmVariant} onPress={handleConfirm}>
                {confirmLabel}
              </Button>
            </footer>
          </>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
};
