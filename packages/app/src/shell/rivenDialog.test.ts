import { describe, expect, it, vi } from 'vitest';

import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import { rivenOf } from '@abacus/data/riven/rivenOf';

import type { Engine } from '@/engine/connectEngine';
import { libraryFiles } from '@/engine/libraryFiles';
import { userLibraryOf } from '@/engine/userLibrary';
import { weaponOf } from '@/testing/library';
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
  const rivens = { onOpenChange: vi.fn() };
  const options = { library, engine, weapon: weaponOf('felarx'), putOn: vi.fn(putOn), rivens };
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

describe('the riven dialog (ABA-352)', () => {
  it('keeps a riven saved beside the others, then puts it on, or says no slot is free', async () => {
    const other = { ...felarxRiven, id: 'user:felarx-other', name: 'Felarx Other' };
    const saved = dialogOf();
    expect(await saved.dialog.onSave(other)).toEqual([]);
    expect(keptIds(saved.engine)).toEqual(['user:felarx-critatis', 'user:felarx-other']);
    expect(saved.putOn).toHaveBeenCalledWith(other, 8);
    const full = dialogOf({ putOn: () => false });
    expect(await full.dialog.onSave(other)).toEqual(['Saved, but no slot is free to equip it']);
  });

  it('keeps two rivens of one weapon and stats with other values both, and one saved twice once (ABA-509)', async () => {
    const riven = (shown: number) => {
      const made = rivenOf({
        name: 'Felarx Critatis',
        gameVersion: '45.0.3',
        slot: 'primary',
        classes: ['shotgun'],
        family: 'felarx',
        stats: [
          { stat: 'critChance', shown },
          { stat: 'multishot', shown: 64 },
        ],
      });
      if (!made.ok) throw new Error(made.problems.join('\n'));
      return made.module;
    };
    // The app makes the dialog again from the library each save leaves.
    let [library, ids] = [loaded(), [] as string[]];
    for (const each of [riven(136.7), riven(120), riven(136.7)]) {
      const { dialog, engine } = dialogOf({ library });
      await dialog.onSave(each);
      [library, ids] = [loaded([...(engine.userFiles.mock.lastCall?.[0] ?? [])]), keptIds(engine)];
    }
    expect(ids).toEqual([felarxRiven.id, riven(136.7).id, riven(120).id]);
  });

  it('opens the riven manager on All rivens (ABA-494)', () => {
    const { dialog, rivens } = dialogOf();
    dialog.onAllRivens?.();
    expect(rivens.onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  });
});
