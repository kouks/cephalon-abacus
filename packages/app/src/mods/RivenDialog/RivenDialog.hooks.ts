import { useState } from 'react';

import type { Module } from '@abacus/data/schema/module';

import { download } from '@/user/download';

import { draftReadingOf, EMPTY_DRAFT, rivenOfDraft } from '../rivenDraft';
import { outcomeOf } from '../rivenFields';
import type { RivenDialogProps } from './RivenDialog';

/** What the file of the user's items is called. */
const EXPORT_NAME = 'abacus-items.json';

/** The riven as typed, saving it, and what went wrong last: it opens on an empty form. */
const useDraft = (props: RivenDialogProps) => {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [errors, setErrors] = useState<readonly string[]>([]);
  const handleOpenChange = (isOpen: boolean) => {
    setErrors([]);
    setDraft(EMPTY_DRAFT);
    props.onOpenChange(isOpen);
  };
  const done = (found: readonly string[]) => {
    if (found.length === 0) handleOpenChange(false);
    else setErrors(found);
  };
  const { weapon, traits } = props;
  const made = rivenOfDraft(draft, weapon, draftReadingOf(draft, weapon, traits));
  return {
    draft,
    errors,
    setErrors,
    done,
    handleOpenChange,
    handleDraft: setDraft,
    save: outcomeOf(made).save,
    handleSave: () => {
      if (made.ok) void props.onSave(made.module).then(done);
    },
  };
};

/**
 * The riven as typed, what went wrong last, the riven to confirm deleting, and what each button
 * does: saving or equipping closes the dialog, unless it went wrong.
 */
export const useRivenDialog = (props: RivenDialogProps) => {
  const { done, setErrors, ...draft } = useDraft(props);
  const [deleting, setDeleting] = useState<Module>();
  return {
    ...draft,
    deleting,
    handleCancel: () => {
      draft.handleOpenChange(false);
    },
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
