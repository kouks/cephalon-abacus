import type { ReactNode } from 'react';
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components';

import { Button } from '../Button/Button';
import * as styles from './Dialog.css';

export type DialogProps = {
  readonly title: string;
  /** Beside the title, a line of what it is of: "At 1.67 s · magazine 2". */
  readonly detail?: string;
  /** Buttons at the header's end, before the close button: the shots either side. */
  readonly tools?: ReactNode;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  readonly children: ReactNode;
  /** The buttons at its foot: the one that finishes it last. */
  readonly actions?: ReactNode;
  /**
   * At its foot's start, before the buttons: what went wrong, said once it has. A dialog with no
   * buttons has a foot for it alone.
   */
  readonly footNote?: ReactNode;
  readonly size?: 'md' | 'wide' | 'lg' | 'xl';
  /** Its body edge to edge, with no padding, for what draws its own: the target dialog's columns. */
  readonly isFlush?: boolean;
  /** Whether a press outside closes it too: not where it asks what mustn't be answered by a slip. */
  readonly isDismissable?: boolean;
};

type HeadProps = Pick<DialogProps, 'title' | 'tools'> & {
  readonly detail: string | undefined;
  readonly onClose: () => void;
};

/** Its title, what it is of beside it, and the buttons at its end, the one that closes it last. */
const Head = ({ title, detail, tools, onClose }: HeadProps) => (
  <header className={styles.header}>
    <Heading slot="title" className={detail === undefined ? styles.title : styles.named}>
      {title}
    </Heading>
    {detail !== undefined && <p className={styles.detail}>{detail}</p>}
    {tools}
    <Button icon="close" label="Close" variant="ghost" onPress={onClose} />
  </header>
);

/** Its buttons, the one that finishes it last, and before them what went wrong. */
const Foot = ({ actions, footNote }: Pick<DialogProps, 'actions' | 'footNote'>) => (
  <footer className={styles.footer}>
    {footNote !== undefined && <div className={styles.footNote}>{footNote}</div>}
    {actions}
  </footer>
);

/**
 * A task on top of the screen. Focus moves into it and stays there; Escape, the close button or a
 * click outside, unless it says not, closes it, and focus goes back to what opened it.
 */
export const Dialog = ({
  title,
  detail,
  tools,
  isOpen,
  onOpenChange,
  children,
  actions,
  footNote,
  size = 'md',
  isFlush = false,
  isDismissable = true,
}: DialogProps) => (
  <ModalOverlay
    className={styles.overlay}
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    isDismissable={isDismissable}
  >
    <Modal className={styles.modals[size]}>
      <AriaDialog className={styles.dialog}>
        {({ close }) => (
          <>
            <Head title={title} detail={detail} tools={tools} onClose={close} />
            <div className={isFlush ? styles.flush : styles.body}>{children}</div>
            {(actions !== undefined || footNote !== undefined) && (
              <Foot actions={actions} footNote={footNote} />
            )}
          </>
        )}
      </AriaDialog>
    </Modal>
  </ModalOverlay>
);
