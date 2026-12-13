import { RIVEN_STAT_IDS } from '@/riven/rivenStats';
import type { RivenTrait } from '@/schema/rivenTrait';

import type { LibraryError } from './libraryError';
import { errorAt } from './libraryError';
import { RIVENS_FILE } from './places';
import type { Located } from './readItems';

/** `rivens.json`, where the library has it, has every stat `RIVEN_STATS` has (ABA-342). */
export const checkRivens = (traits: readonly Located<RivenTrait>[]): readonly LibraryError[] => {
  if (traits.length === 0) return [];
  const ids = new Set(traits.map(({ item }) => item.id));
  return RIVEN_STAT_IDS.filter((id) => !ids.has(id)).map((id) =>
    errorAt(RIVENS_FILE, [], `No riven stat "${id}" (riven/rivenStats.ts)`),
  );
};
