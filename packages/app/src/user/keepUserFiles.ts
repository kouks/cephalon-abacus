import type { Library } from '@abacus/data/load/library';
import type { LibraryFile } from '@abacus/data/load/readItems';
import { userFilesOf } from '@abacus/data/load/userItems';

import type { Engine } from '@/engine/connectEngine';
import type { UserReply } from '@/engine/protocol';
import { browserStorage } from '@/sample/stored';

import { withRivenIds } from './rivenIds';
import { filesIn, mergedFiles, saveUserFiles } from './userFiles';

/** What went wrong loading the user's files, if anything. */
export const errorsOf = (reply: UserReply) => (reply.status === 'loaded' ? [] : reply.errors);

/**
 * The user's files loaded with the library's in place of those before and, once the engine takes
 * them, kept in the browser as the library has them (ABA-351); or why it doesn't take them.
 */
export const keepUserFiles = async (
  engine: Pick<Engine, 'userFiles'>,
  files: readonly LibraryFile[],
): Promise<UserReply> => {
  const reply = await engine.userFiles(files);
  if (reply.status === 'loaded') saveUserFiles(browserStorage(), userFilesOf(reply.library));
  return reply;
};

/**
 * An export's items added to the user's, each replacing one of its id, an old export's rivens under
 * the ids their stats make (ABA-509); or why not.
 */
export const importUserFiles = async (
  engine: Pick<Engine, 'userFiles'>,
  library: Library,
  text: string,
): Promise<UserReply> => {
  const files = filesIn(text);
  if (typeof files === 'string') return { status: 'invalid', errors: [files] };
  return keepUserFiles(engine, mergedFiles(userFilesOf(library), withRivenIds(files).files));
};
