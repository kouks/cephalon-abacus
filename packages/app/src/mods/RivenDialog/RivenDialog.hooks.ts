import { useState } from 'react';

import { rivenKindOf } from '@abacus/data/riven/rivenReading';
import type { Module } from '@abacus/data/schema/module';

import { download } from '@/user/download';

import { draftReadingOf, EMPTY_DRAFT, type RivenDraft, rivenOfDraft } from '../rivenDraft';
import { outcomeOf } from '../rivenFields';
import { draftOfRead, rivenStatsIn } from '../rivenText';
import type { RivenDialogProps } from './RivenDialog';

/** What the file of the user's items is called. */
const EXPORT_NAME = 'abacus-items.json';

/** What was read off the last screenshot, or why it couldn't be. */
type Shot = { readonly note?: string; readonly error?: string };

const noteOf = (count: number, unread: readonly string[]) =>
  [
    `Read ${String(count)} ${count === 1 ? 'stat' : 'stats'}: check each against the card.`,
    'The card rounds what it shows, so +136% may be +135.96%: type the exact value if you know it.',
    ...(unread.length > 0 ? [`Not read: ${unread.join('; ')}.`] : []),
  ].join(' ');

/** The riven as typed, saving it, and what went wrong last: it opens on an empty form. */
const useDraft = (props: RivenDialogProps) => {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [shot, setShot] = useState<Shot>({});
  const handleOpenChange = (isOpen: boolean) => {
    setErrors([]);
    setDraft(EMPTY_DRAFT);
    setShot({});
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
    shot,
    setShot,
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

type Into = {
  readonly handleDraft: (draft: RivenDraft) => void;
  readonly setShot: (shot: Shot) => void;
};

/** A screenshot of a riven read into the form (ABA-110), or why it can't be. */
const useScreenshot = ({ readText, weapon, traits }: RivenDialogProps, into: Into) => {
  const [isReading, setReading] = useState(false);
  const read = async (image: Blob): Promise<Shot> => {
    const { stats, unread } = rivenStatsIn(await readText(image));
    if (stats.length === 0) return { error: 'No riven stats in it: is it a riven’s card?' };
    into.handleDraft(draftOfRead(stats, { kind: rivenKindOf(weapon), traits }));
    return { note: noteOf(stats.length, unread) };
  };
  const handleImage = (image: Blob) => {
    setReading(true);
    void read(image)
      .catch((error: unknown) => ({ error: `Couldn’t read it: ${String(error)}` }))
      .then(into.setShot)
      .finally(() => {
        setReading(false);
      });
  };
  return { isReading, handleImage };
};

/**
 * The riven as typed, what went wrong last, the riven to confirm deleting, and what each button
 * does: saving or equipping closes the dialog, unless it went wrong. A screenshot fills the form.
 */
export const useRivenDialog = (props: RivenDialogProps) => {
  const { done, setErrors, setShot, ...draft } = useDraft(props);
  const screenshot = useScreenshot(props, { handleDraft: draft.handleDraft, setShot });
  const [deleting, setDeleting] = useState<Module>();
  return {
    ...draft,
    ...screenshot,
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
