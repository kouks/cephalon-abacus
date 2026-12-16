import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { ErrorList } from '@/ui/ErrorList/ErrorList';
import { ImageDrop } from '@/ui/ImageDrop/ImageDrop';
import { defined } from '@/ui/props';

import type { Traits } from '../rivenDraft';
import { RivenForm } from '../RivenForm/RivenForm';
import * as styles from './RivenDialog.css';
import { useRivenDialog } from './RivenDialog.hooks';

export type RivenDialogProps = {
  readonly weapon: Weapon;
  /** The library's riven stats: what each rolls. */
  readonly traits: Traits;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /**
   * Keeps a riven and equips it at max rank, or, editing, puts it in place of the one edited;
   * resolves to what went wrong, if anything.
   */
  readonly onSave: (riven: Module) => Promise<readonly string[]>;
  /** Opens the riven manager, every riven kept: All rivens closes this dialog first (ABA-494). */
  readonly onAllRivens?: () => void;
  /** A kept riven to edit, its form filled from it, and the builds it is on (ABA-510). */
  readonly editing?: { readonly riven: Module; readonly builds: readonly string[] };
  /** The text in a screenshot (`ocr/readText`), which fills the form. */
  readonly readText: (image: Blob) => Promise<string>;
};

const Actions = ({ handleCancel, handleSave, save, words }: ReturnType<typeof useRivenDialog>) => (
  <>
    <Button onPress={handleCancel}>Cancel</Button>
    <Button variant="primary" onPress={handleSave} {...save}>
      {words.save}
    </Button>
  </>
);

/**
 * A riven for the build's weapon, made from what its card shows, typed or read off a screenshot
 * (ABA-110), kept in this browser and equipped (ABA-352). The rivens kept are the riven manager's,
 * which All rivens opens (ABA-494), and which edits one here, the form filled (ABA-510).
 */
export const RivenDialog = (props: RivenDialogProps) => {
  const dialog = useRivenDialog(props);
  return (
    <Dialog
      title={dialog.words.title}
      {...defined({ detail: dialog.words.detail })}
      size="wide"
      isOpen={props.isOpen}
      onOpenChange={dialog.handleOpenChange}
      tools={
        props.onAllRivens !== undefined && (
          <Button variant="ghost" size="sm" onPress={dialog.handleAllRivens}>
            All rivens
          </Button>
        )
      }
      actions={<Actions {...dialog} />}
      footNote={<ErrorList errors={dialog.errors} />}
    >
      <div className={styles.body}>
        <ImageDrop
          title="Paste a screenshot of the riven"
          onImage={dialog.handleImage}
          isReading={dialog.isReading}
          {...(dialog.shotError === undefined ? {} : { error: dialog.shotError })}
        />
        <RivenForm
          weapon={props.weapon}
          traits={props.traits}
          value={dialog.draft}
          onChange={dialog.handleDraft}
        />
      </div>
    </Dialog>
  );
};
