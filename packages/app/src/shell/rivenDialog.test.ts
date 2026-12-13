import { describe, expect, it, vi } from 'vitest';

import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';

import type { Engine } from '@/engine/connectEngine';
import { libraryFiles } from '@/engine/libraryFiles';
import { userLibraryOf } from '@/engine/userLibrary';
import { library as builtIn, weaponOf } from '@/testing/library';
import { felarxRiven, userModules } from '@/testing/userRiven';

import { rivenDialogOf } from './rivenDialog';

const loaded = (files = [userModules(felarxRiven)]) => {
  const reply = userLibraryOf(libraryFiles, files);
  if (reply.status !== 'loaded') throw new Error(reply.errors.join('\n'));
  return reply.library;
};

type Options = { readonly library?: Library; readonly putOn?: () => boolean };

const dialogOf = ({ library = loaded(), putOn = () => true }: Options = {}) => {
  const engine = {
    userFiles: vi.fn<Engine['userFiles']>((files) =>
      Promise.resolve(userLibraryOf(libraryFiles, files)),
    ),
  };
  const unequip = vi.fn();
  const options = { library, engine, weapon: weaponOf('felarx'), putOn: vi.fn(putOn), unequip };
  return { ...options, dialog: rivenDialogOf(options) };
};

/** The ids of the items the engine was last given to keep. */
const keptIds = ({
  userFiles,
}: {
  readonly userFiles: ReturnType<typeof vi.fn<Engine['userFiles']>>;
}) =>
  (userFiles.mock.lastCall?.[0] ?? []).flatMap(({ text }: LibraryFile) =>
    (JSON.parse(text) as { items: { id: string }[] }).items.map(({ id }) => id),
  );

describe('the riven dialog’s rivens (ABA-352)', () => {
  it('are the user’s that fit the weapon', () => {
    expect(dialogOf().dialog.rivens.map(({ id }) => id)).toEqual(['user:felarx-critatis']);
    expect(dialogOf({ library: builtIn }).dialog.rivens).toEqual([]);
  });

  it('keeps a riven saved beside the others, then puts it on, or says no slot is free', async () => {
    const other = { ...felarxRiven, id: 'user:felarx-other', name: 'Felarx Other' };
    const saved = dialogOf();
    expect(await saved.dialog.onSave(other, 8)).toEqual([]);
    expect(keptIds(saved.engine)).toEqual(['user:felarx-critatis', 'user:felarx-other']);
    expect(saved.putOn).toHaveBeenCalledWith(other, 8);
    const full = dialogOf({ putOn: () => false });
    expect(await full.dialog.onSave(other, 8)).toEqual([
      'Felarx Other is kept. No slot is free: empty one, then equip it from Your rivens',
    ]);
  });

  it('takes a riven deleted off the build, and out of the kept items', async () => {
    const { dialog, engine, unequip } = dialogOf();
    expect(await dialog.onDelete('user:felarx-critatis')).toEqual([]);
    expect(unequip).toHaveBeenCalledWith('user:felarx-critatis');
    expect(keptIds(engine)).toEqual([]);
  });

  it('says why an import is refused', async () => {
    const [error] = await dialogOf().dialog.onImport('[]');
    expect(error).toBe('Not an export of items: it is no object of files');
  });
});
