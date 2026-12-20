import { useState } from 'react';

import { must } from '@abacus/data/assert';

import type { Weapon } from '@abacus/data/schema/weapon';

import type { ReadWord } from '@/ocr/words';

import type { Build } from '../builds';
import { buildIn, importedBuild, type ReadBuild } from '../screenshotBuild';
import { stanceTextOf, tilesOf } from '../screenshotTiles';
import type { ImportDialogProps } from './ImportDialog';

const NOTHING = 'No weapon or mods in it: is it a screenshot of the weapon’s mods in the arsenal?';

type Outcome = { readonly read?: ReadBuild; readonly error?: string };

const namesOf = (read: ReadBuild) => read.unfit.map(({ name }) => name).join(', ');

/** What a screenshot's words read to; or that they name nothing, or only another weapon's mods. */
const outcomeOf = (words: readonly ReadWord[], { library }: ImportDialogProps, weapon: Weapon) => {
  const read = buildIn(words, library, weapon);
  if (read.weapon !== undefined || read.slots.length > 0) return { read };
  if (read.unfit.length === 0) return { error: NOTHING };
  return {
    error: `Read ${namesOf(read)}: none fits the ${weapon.name}. Choose the weapon they’re on, then import again.`,
  };
};

/** The mods read that the weapon can't take, which the review says it leaves out. */
const leftOutOf = (read: ReadBuild | undefined, weapon: Weapon) => {
  if (read === undefined || read.unfit.length === 0) return undefined;
  const fit = read.unfit.length === 1 ? 'it doesn’t fit' : 'they don’t fit';
  return `Left out, as ${fit} the ${(read.weapon?.item ?? weapon).name}: ${namesOf(read)}`;
};

/** The slots read, the stance, the weapon if another, what it leaves out, and whether the build loses mods. */
const reviewOf = (read: ReadBuild | undefined, build: Build, weapon: Weapon) => ({
  tiles: read && tilesOf(read),
  stance: read && stanceTextOf(read, weapon),
  weapons: { from: weapon.name, to: read?.weapon?.item.name },
  leftOut: leftOutOf(read, weapon),
  isLosing: Object.keys(build.slots).length > 0,
});

/** The screenshot read, or why not; then the changes it makes, until the player replaces the build. */
export const useImportDialog = (props: ImportDialogProps) => {
  const { library, build, readWords } = props;
  const [{ read, error }, setOutcome] = useState<Outcome>({});
  const [isReading, setReading] = useState(false);
  const weapon = must(library.weapons.get(build.build.weaponId), 'The build’s weapon is known');
  const handleOpenChange = (isOpen: boolean) => {
    setOutcome({});
    props.onOpenChange(isOpen);
  };
  const handleImage = (image: Blob) => {
    setReading(true);
    void readWords(image)
      .then((words) => {
        setOutcome(outcomeOf(words, props, weapon));
      })
      .catch((reason: unknown) => {
        setOutcome({ error: `Couldn’t read it: ${String(reason)}` });
      })
      .finally(() => {
        setReading(false);
      });
  };
  return {
    ...reviewOf(read, build, weapon),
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
