import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';
import { FileTrigger, GridList, GridListItem } from 'react-aria-components';

import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Icon } from '@/ui/Icon/Icon';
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
  /** Adds an export's items to the user's. */
  readonly onImport: (text: string) => Promise<readonly string[]>;
  /** The user's items, as a file to keep or move to another browser. */
  readonly exported: () => string;
  /** The text in a screenshot (`ocr/readText`), which fills the form. */
  readonly readText: (image: Blob) => Promise<string>;
};

type Of = ReturnType<typeof useRivenDialog> & Pick<RivenDialogProps, 'rivens' | 'weapon'>;

/** The user's rivens for the weapon, to look at: each opens on hover or keyboard focus. */
const YourRivens = ({ rivens, weapon, handleExport, handleImport }: Of) => (
  <section aria-labelledby="your-rivens" className={styles.rail}>
    <h3 id="your-rivens" className={subhead}>
      Your rivens
    </h3>
    <div className={styles.transfer}>
      <Button size="sm" onPress={handleExport}>
        Export
      </Button>
      <FileTrigger acceptedFileTypes={['application/json']} onSelect={handleImport}>
        <Button size="sm">Import</Button>
      </FileTrigger>
    </div>
    {rivens.length === 0 ? (
      <p className={styles.none}>None for the {weapon.name} yet</p>
    ) : (
      <GridList aria-labelledby="your-rivens" items={rivens} className={styles.list}>
        {(riven) => (
          <GridListItem id={riven.id} textValue={riven.name} className={styles.riven}>
            <ModCard mod={riven} isCollapsible />
          </GridListItem>
        )}
      </GridList>
    )}
  </section>
);

const Actions = ({ handleCancel, handleSave, save }: ReturnType<typeof useRivenDialog>) => (
  <>
    <Button onPress={handleCancel}>Cancel</Button>
    <Button variant="primary" onPress={handleSave} {...save}>
      Save and equip
    </Button>
  </>
);

/** What went wrong saving or importing, at the foot's start. */
const Errors = ({ errors }: { readonly errors: readonly string[] }) => (
  <div role="alert" className={styles.errors}>
    {errors.map((error) => (
      <p key={error} className={styles.error}>
        <Icon name="warning" />
        {error}
      </p>
    ))}
  </div>
);

/**
 * A riven for the build's weapon, made from what its card shows, typed or read off a screenshot
 * (ABA-110), kept in this browser and equipped (ABA-352); beside it the user's rivens for it, to
 * look at, export or import (ABA-370).
 */
export const RivenDialog = (props: RivenDialogProps) => {
  const dialog = useRivenDialog(props);
  return (
    <Dialog
      title="Add riven"
      detail="Kept in this browser"
      size="lg"
      isFlush
      isOpen={props.isOpen}
      onOpenChange={dialog.handleOpenChange}
      actions={<Actions {...dialog} />}
      footNote={<Errors errors={dialog.errors} />}
    >
      <div className={styles.layout}>
        <div className={styles.main}>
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
        <YourRivens {...dialog} rivens={props.rivens} weapon={props.weapon} />
      </div>
    </Dialog>
  );
};
