import { type Dispatch, type SetStateAction, useState } from 'react';

import { rivenKindOf } from '@abacus/data/riven/rivenReading';

import { onBuildsText } from '../keptRivens';
import { draftReadingOf, EMPTY_DRAFT, type RivenDraft, rivenOfDraft } from '../rivenDraft';
import { saveOf } from '../rivenFields';
import { draftOfKept, draftOfRead, rivenStatsIn } from '../rivenText';
import type { RivenDialogProps } from './RivenDialog';

/** What it opens on: an empty form, or the riven edited's. */
const startOf = ({ editing, weapon, traits }: RivenDialogProps) =>
  editing === undefined
    ? EMPTY_DRAFT
    : draftOfKept(editing.riven, { kind: rivenKindOf(weapon), traits });

/** What it says it does: adds a riven, kept in this browser, or edits one, on the builds named. */
const wordsOf = ({ editing }: RivenDialogProps) =>
  editing === undefined
    ? { title: 'Add riven', detail: 'Kept in this browser', save: 'Save and equip' }
    : { title: 'Edit riven', detail: onBuildsText(editing.builds), save: 'Save riven' };

/** The riven as typed, saving it, and what went wrong last: it opens on its form as it started. */
const useDraft = (props: RivenDialogProps) => {
  const [start] = useState(() => startOf(props));
  const [draft, setDraft] = useState(start);
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [shotError, setShotError] = useState<string>();
  const handleOpenChange = (isOpen: boolean) => {
    setErrors([]);
    setDraft(start);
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
  readonly handleDraft: Dispatch<SetStateAction<RivenDraft>>;
  readonly setShotError: (error: string | undefined) => void;
};

/** A screenshot of a riven read into the form (ABA-110), its polarity left, or why it can't be. */
const useScreenshot = ({ readText, weapon, traits }: RivenDialogProps, into: Into) => {
  const [isReading, setReading] = useState(false);
  const read = async (image: Blob) => {
    const stats = rivenStatsIn(await readText(image));
    if (stats.length === 0) return 'No riven stats in it: is it a riven’s card?';
    const filled = draftOfRead(stats, { kind: rivenKindOf(weapon), traits });
    into.handleDraft(({ polarity }) => ({ ...filled, polarity }));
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
 * unless it went wrong, and All rivens closes it as Cancel does. A screenshot fills the form.
 */
export const useRivenDialog = (props: RivenDialogProps) => {
  const { setShotError, ...draft } = useDraft(props);
  const screenshot = useScreenshot(props, { handleDraft: draft.handleDraft, setShotError });
  return {
    ...draft,
    ...screenshot,
    words: wordsOf(props),
    handleCancel: () => {
      draft.handleOpenChange(false);
    },
    handleAllRivens: () => {
      draft.handleOpenChange(false);
      props.onAllRivens?.();
    },
  };
};
