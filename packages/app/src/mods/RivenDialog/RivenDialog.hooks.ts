import { useState } from 'react';

import type { Module } from '@abacus/data/schema/module';

import { download } from '@/user/download';

import type { RivenDialogProps } from './RivenDialog';

/** What the file of the user's items is called. */
const EXPORT_NAME = 'abacus-items.json';

/**
 * What went wrong last, the riven to confirm deleting, and what each button does: saving or
 * equipping closes the dialog, unless it went wrong.
 */
export const useRivenDialog = (props: RivenDialogProps) => {
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [deleting, setDeleting] = useState<Module>();
  const handleOpenChange = (isOpen: boolean) => {
    setErrors([]);
    props.onOpenChange(isOpen);
  };
  const done = (found: readonly string[]) => {
    setErrors(found);
    if (found.length === 0) props.onOpenChange(false);
  };
  return {
    errors,
    deleting,
    handleOpenChange,
    handleSave: (riven: Module, rank: number) => void props.onSave(riven, rank).then(done),
    handleEquip: (modId: string) => {
      done(props.onEquip(modId));
    },
    handleDelete: setDeleting,
    handleDeleteOpen: (isOpen: boolean) => {
      if (!isOpen) setDeleting(undefined);
    },
    handleConfirmDelete: () => {
      if (deleting !== undefined) void props.onDelete(deleting.id).then(setErrors);
    },
    handleExport: () => {
      download(props.exported(), EXPORT_NAME);
    },
    handleImport: (files: FileList | null) => {
      void files?.[0]?.text().then(props.onImport).then(setErrors);
    },
  };
};
