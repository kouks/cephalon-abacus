import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';
import { FileTrigger } from 'react-aria-components';

import { AlertDialog } from '@/ui/AlertDialog/AlertDialog';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { ImageDrop } from '@/ui/ImageDrop/ImageDrop';

import { ModCard } from '../ModCard/ModCard';
import type { Traits } from '../rivenDraft';
import { RivenForm } from '../RivenForm/RivenForm';
import * as styles from './RivenDialog.css';
import { useRivenDialog } from './RivenDialog.hooks';

export type RivenDialogProps = {
  readonly weapon: Weapon;
  /** The library's riven stats: what each rolls. */
  readonly traits: Traits;
  /** The user's rivens that fit the weapon. */
  readonly rivens: readonly Module[];
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** Keeps a riven and equips it at max rank; resolves to what went wrong, if anything. */
  readonly onSave: (riven: Module) => Promise<readonly string[]>;
  /** Equips one of the user's rivens at its max rank, or says why not. */
  readonly onEquip: (modId: string) => readonly string[];
  readonly onDelete: (modId: string) => Promise<readonly string[]>;
  /** Adds an export's items to the user's. */
  readonly onImport: (text: string) => Promise<readonly string[]>;
  /** The user's items, as a file to keep or move to another browser. */
  readonly exported: () => string;
  /** The text in a screenshot (`ocr/readText`), which fills the form. */
  readonly readText: (image: Blob) => Promise<string>;
};

type Of = ReturnType<typeof useRivenDialog> & { readonly rivens: readonly Module[] };

const YourRivens = ({ rivens, handleEquip, handleDelete, handleExport, handleImport }: Of) => (
  <section aria-labelledby="your-rivens" className={styles.yours}>
    <header className={styles.head}>
      <h3 id="your-rivens" className={styles.title}>
        Your rivens
      </h3>
      <Button size="sm" onPress={handleExport}>
        Export
      </Button>
      <FileTrigger acceptedFileTypes={['application/json']} onSelect={handleImport}>
        <Button size="sm">Import</Button>
      </FileTrigger>
    </header>
    {rivens.length === 0 && <p className={styles.none}>None for this weapon yet.</p>}
    <ul className={styles.list}>
      {rivens.map((riven) => (
        <li key={riven.id} aria-label={riven.name} className={styles.riven}>
          <ModCard mod={riven} />
          <Button size="sm" onPress={() => handleEquip(riven.id)}>
            Equip
          </Button>
          <Button size="sm" variant="ghost" onPress={() => handleDelete(riven)}>
            Delete
          </Button>
        </li>
      ))}
    </ul>
  </section>
);

/** The drop target for a screenshot of the riven, and what was read off it (ABA-110). */
const Screenshot = (dialog: ReturnType<typeof useRivenDialog>) => (
  <div className={styles.screenshot}>
    <ImageDrop
      title="Paste a screenshot of the riven"
      onImage={dialog.handleImage}
      isReading={dialog.isReading}
      {...(dialog.shot.error === undefined ? {} : { error: dialog.shot.error })}
    />
    {dialog.shot.note !== undefined && (
      <p role="status" className={styles.note}>
        {dialog.shot.note}
      </p>
    )}
  </div>
);

const Actions = ({ handleCancel, handleSave, save }: ReturnType<typeof useRivenDialog>) => (
  <>
    <Button onPress={handleCancel}>Cancel</Button>
    <Button variant="primary" onPress={handleSave} {...save}>
      Save and equip
    </Button>
  </>
);

const Errors = ({ errors }: { readonly errors: readonly string[] }) =>
  errors.length > 0 && (
    <ul role="alert" className={styles.errors}>
      {errors.map((error) => (
        <li key={error}>{error}</li>
      ))}
    </ul>
  );

/**
 * A riven for the build's weapon, made from what its card shows, typed or read off a screenshot
 * (ABA-110), kept in this browser and equipped (ABA-352); and beside it the user's rivens for it,
 * to equip or delete, export or import.
 */
export const RivenDialog = (props: RivenDialogProps) => {
  const dialog = useRivenDialog(props);
  return (
    <Dialog
      title="Add riven"
      detail="Kept in this browser"
      size="lg"
      isOpen={props.isOpen}
      onOpenChange={dialog.handleOpenChange}
      actions={<Actions {...dialog} />}
    >
      <div className={styles.layout}>
        <div className={styles.main}>
          <RivenForm
            weapon={props.weapon}
            traits={props.traits}
            value={dialog.draft}
            onChange={dialog.handleDraft}
          >
            <Screenshot {...dialog} />
          </RivenForm>
          <Errors errors={dialog.errors} />
        </div>
        <YourRivens {...dialog} rivens={props.rivens} />
      </div>
      <AlertDialog
        title={`Delete ${dialog.deleting?.name ?? 'the riven'}?`}
        confirmLabel="Delete riven"
        isDestructive
        isOpen={dialog.deleting !== undefined}
        onOpenChange={dialog.handleDeleteOpen}
        onConfirm={dialog.handleConfirmDelete}
      >
        It goes from this browser, and from the builds that have it on.
      </AlertDialog>
    </Dialog>
  );
};
