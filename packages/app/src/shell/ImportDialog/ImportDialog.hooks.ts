import { useState } from 'react';

import { must } from '@abacus/data/assert';

import type { Weapon } from '@abacus/data/schema/weapon';

import { buildIn, importedBuild, type ReadBuild, reviewOf } from '../screenshotBuild';
import type { ImportDialogProps } from './ImportDialog';

const NOTHING = 'No weapon or mods in it: is it a screenshot of the weapon’s mods in the arsenal?';

type Outcome = { readonly read?: ReadBuild; readonly error?: string };

/** What a screenshot's text reads to, or that it names nothing. */
const outcomeOf = (text: string, { library }: ImportDialogProps, weapon: Weapon): Outcome => {
  const read = buildIn(text, library, weapon);
  const isEmpty = read.weapon === undefined && read.slots.length === 0;
  return isEmpty ? { error: NOTHING } : { read };
};

/** The screenshot read, or why not; then the changes it makes, until the player replaces the build. */
export const useImportDialog = (props: ImportDialogProps) => {
  const { library, build, readText } = props;
  const [{ read, error }, setOutcome] = useState<Outcome>({});
  const [isReading, setReading] = useState(false);
  const weapon = must(library.weapons.get(build.build.weaponId), 'The build’s weapon is known');
  const handleOpenChange = (isOpen: boolean) => {
    setOutcome({});
    props.onOpenChange(isOpen);
  };
  const handleImage = (image: Blob) => {
    setReading(true);
    void readText(image)
      .then((text) => {
        setOutcome(outcomeOf(text, props, weapon));
      })
      .catch((reason: unknown) => {
        setOutcome({ error: `Couldn’t read it: ${String(reason)}` });
      })
      .finally(() => {
        setReading(false);
      });
  };
  return {
    rows: read === undefined ? undefined : reviewOf(build, read, library),
    error,
    isReading,
    handleImage,
    handleOpenChange,
    handleCancel: () => {
      handleOpenChange(false);
    },
    handleReplace: () => {
      if (read !== undefined) props.onReplace(importedBuild(build, read, library));
      handleOpenChange(false);
    },
  };
};
