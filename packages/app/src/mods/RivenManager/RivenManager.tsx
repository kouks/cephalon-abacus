import type { Module } from '@abacus/data/schema/module';
import { Button as AriaButton, FileTrigger, GridList, GridListItem } from 'react-aria-components';

import { AlertDialog } from '@/ui/AlertDialog/AlertDialog';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { ErrorList } from '@/ui/ErrorList/ErrorList';
import { Icon } from '@/ui/Icon/Icon';

import { corner, cornerButton } from '../Corner.css';
import { ModCard } from '../ModCard/ModCard';
import * as styles from './RivenManager.css';
import { useRivenManager } from './RivenManager.hooks';

export type RivenManagerProps = {
  /** Every riven the user has kept, whatever its weapon. */
  readonly rivens: readonly Module[];
  /** The builds a riven is on, as their tabs name them: "A · Felarx". */
  readonly buildsWith: (id: string) => readonly string[];
  /** Deletes a riven from the user's items and every build; resolves to what went wrong. */
  readonly onDelete: (id: string) => Promise<readonly string[]>;
  /** Adds an export's items to the user's. */
  readonly onImport: (text: string) => Promise<readonly string[]>;
  /** The user's items, as a file to keep or move to another browser. */
  readonly exported: () => string;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
};

type Manager = { readonly manager: ReturnType<typeof useRivenManager> };

const HOW = 'To add a riven, open a build of its weapon and press Add riven.';

/** Export and Import, at the header's end. */
const Tools = ({ manager }: Manager) => (
  <div className={styles.tools}>
    <Button size="sm" onPress={manager.handleExport} {...manager.exporting}>
      Export
    </Button>
    <FileTrigger acceptedFileTypes={['application/json']} onSelect={manager.handleImport}>
      <Button size="sm">Import</Button>
    </FileTrigger>
  </div>
);

/** A riven to look at, which opens on hover or keyboard focus, and its bin on the corner. */
const Kept = ({ manager, riven }: Manager & { readonly riven: Module }) => (
  <GridListItem id={riven.id} textValue={riven.name} className={styles.riven}>
    <ModCard mod={riven} isCollapsible />
    <span className={corner}>
      <AriaButton
        className={cornerButton}
        aria-label={`Delete ${riven.name}`}
        onPress={() => {
          manager.handleAsk(riven);
        }}
      >
        <Icon name="bin" />
      </AriaButton>
    </span>
  </GridListItem>
);

/** Every riven kept, by name, or how to keep one. */
const Rivens = ({ manager }: Manager) =>
  manager.isEmpty ? (
    <EmptyState title="No rivens yet">{HOW}</EmptyState>
  ) : (
    <div className={styles.body}>
      <p className={styles.how}>{HOW}</p>
      <GridList aria-label="Rivens" items={manager.rivens} className={styles.list}>
        {(riven) => <Kept manager={manager} riven={riven} />}
      </GridList>
    </div>
  );

/**
 * Every riven the user has kept in this browser, to look at, export, import or delete, which asks
 * first and names the builds it comes off (ABA-493). A riven is added from a build of its weapon.
 */
export const RivenManager = (props: RivenManagerProps) => {
  const manager = useRivenManager(props);
  const { question } = manager;
  return (
    <>
      <Dialog
        title="Rivens"
        detail="Kept in this browser"
        size="wide"
        isOpen={props.isOpen}
        onOpenChange={manager.handleOpenChange}
        tools={<Tools manager={manager} />}
        footNote={manager.errors.length > 0 ? <ErrorList errors={manager.errors} /> : undefined}
      >
        <Rivens manager={manager} />
      </Dialog>
      <AlertDialog
        title={question.title}
        confirmLabel="Delete riven"
        isDestructive
        isOpen={question.isOpen}
        onOpenChange={question.onOpenChange}
        onConfirm={question.onConfirm}
      >
        {question.text}
      </AlertDialog>
    </>
  );
};
