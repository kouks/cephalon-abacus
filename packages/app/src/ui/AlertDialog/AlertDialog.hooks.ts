import type { AlertDialogProps } from './AlertDialog';

/** Confirming does the thing, then closes, as Cancel does without it. */
export const useAlertDialog = ({ onConfirm, onOpenChange, isDestructive }: AlertDialogProps) =>
  ({
    handleConfirm: () => {
      onConfirm();
      onOpenChange(false);
    },
    handleCancel: () => onOpenChange(false),
    confirmVariant: isDestructive === true ? 'danger' : 'primary',
  }) as const;
