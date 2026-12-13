import { useState } from 'react';

import type { Module } from '@abacus/data/schema/module';

import { download } from '@/user/download';

import type { RivenDraft } from '../rivenDraft';
import { rivenStatsIn } from '../rivenText';
import type { RivenDialogProps } from './RivenDialog';

/** What the file of the user's items is called. */
const EXPORT_NAME = 'abacus-items.json';

type Screenshot = {
  /** What the form starts from: its stats read, at rank 8. */
  readonly draft?: RivenDraft;
  /** Each reading remakes the form, from what was read. */
  readonly key: number;
  readonly note?: string;
  readonly error?: string;
};

const noteOf = (count: number, unread: readonly string[]) =>
  [
    `Read ${String(count)} ${count === 1 ? 'stat' : 'stats'}: check each, and the rank, against the card.`,
    'The card rounds what it shows, so +136% may be +135.96%: type the exact value if you know it.',
    ...(unread.length > 0 ? [`Not read: ${unread.join('; ')}.`] : []),
  ].join(' ');

/** A screenshot of a riven read into the form (ABA-110), or why it can't be. */
const useScreenshot = (readText: RivenDialogProps['readText']) => {
  const [shot, setShot] = useState<Screenshot>({ key: 0 });
  const [isReading, setReading] = useState(false);
  const read = async (image: Blob): Promise<Screenshot> => {
    const { stats, count, unread } = rivenStatsIn(await readText(image));
    if (count === 0) return { key: shot.key, error: 'No riven stats in it: is it a riven’s card?' };
    return { key: shot.key + 1, draft: { name: '', rank: 8, stats }, note: noteOf(count, unread) };
  };
  const handleImage = (image: Blob) => {
    setReading(true);
    void read(image)
      .catch((error: unknown) => ({ key: shot.key, error: `Couldn’t read it: ${String(error)}` }))
      .then(setShot)
      .finally(() => {
        setReading(false);
      });
  };
  return { shot, isReading, handleImage };
};

/**
 * What went wrong last, the riven to confirm deleting, and what each button does: saving or
 * equipping closes the dialog, unless it went wrong. A screenshot fills the form.
 */
export const useRivenDialog = (props: RivenDialogProps) => {
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [deleting, setDeleting] = useState<Module>();
  const screenshot = useScreenshot(props.readText);
  const handleOpenChange = (isOpen: boolean) => {
    setErrors([]);
    props.onOpenChange(isOpen);
  };
  const done = (found: readonly string[]) => {
    setErrors(found);
    if (found.length === 0) props.onOpenChange(false);
  };
  return {
    ...screenshot,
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
