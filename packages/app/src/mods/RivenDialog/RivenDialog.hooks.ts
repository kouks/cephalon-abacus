import { useState } from 'react';

import { rivenKindOf } from '@abacus/data/riven/rivenReading';

import { download } from '@/user/download';

import { draftReadingOf, EMPTY_DRAFT, type RivenDraft, rivenOfDraft } from '../rivenDraft';
import { saveOf } from '../rivenFields';
import { draftOfRead, rivenStatsIn } from '../rivenText';
import type { RivenDialogProps } from './RivenDialog';

/** What the file of the user's items is called. */
const EXPORT_NAME = 'abacus-items.json';

/** The riven as typed, saving it, and what went wrong last: it opens on an empty form. */
const useDraft = (props: RivenDialogProps) => {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [shotError, setShotError] = useState<string>();
  const handleOpenChange = (isOpen: boolean) => {
    setErrors([]);
    setDraft(EMPTY_DRAFT);
    setShotError(undefined);
    props.onOpenChange(isOpen);
  };
  const { weapon, traits } = props;
  const made = rivenOfDraft(draft, weapon, draftReadingOf(draft, weapon, traits));
  return {
    draft,
    errors,
    shotError,
    setShotError,
    setErrors,
    handleOpenChange,
    handleDraft: setDraft,
    save: saveOf(made),
    handleSave: () => {
      if (!made.ok) return;
      void props.onSave(made.module).then((found) => {
        if (found.length === 0) handleOpenChange(false);
        else setErrors(found);
      });
    },
  };
};

type Into = {
  readonly handleDraft: (draft: RivenDraft) => void;
  readonly setShotError: (error: string | undefined) => void;
};

/** A screenshot of a riven read into the form (ABA-110), or why it can't be. */
const useScreenshot = ({ readText, weapon, traits }: RivenDialogProps, into: Into) => {
  const [isReading, setReading] = useState(false);
  const read = async (image: Blob) => {
    const stats = rivenStatsIn(await readText(image));
    if (stats.length === 0) return 'No riven stats in it: is it a riven’s card?';
    into.handleDraft(draftOfRead(stats, { kind: rivenKindOf(weapon), traits }));
    return undefined;
  };
  const handleImage = (image: Blob) => {
    setReading(true);
    void read(image)
      .catch((error: unknown) => `Couldn’t read it: ${String(error)}`)
      .then(into.setShotError)
      .finally(() => {
        setReading(false);
      });
  };
  return { isReading, handleImage };
};

/**
 * The riven as typed, what went wrong last, and what each button does: saving closes the dialog,
 * unless it went wrong. A screenshot fills the form.
 */
export const useRivenDialog = (props: RivenDialogProps) => {
  const { setErrors, setShotError, ...draft } = useDraft(props);
  const screenshot = useScreenshot(props, { handleDraft: draft.handleDraft, setShotError });
  return {
    ...draft,
    ...screenshot,
    handleCancel: () => {
      draft.handleOpenChange(false);
    },
    handleExport: () => {
      download(props.exported(), EXPORT_NAME);
    },
    handleImport: (files: FileList | null) => {
      void files?.[0]?.text().then(props.onImport).then(setErrors);
    },
  };
};
