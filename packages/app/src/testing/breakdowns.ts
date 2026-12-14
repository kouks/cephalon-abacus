import { must } from '@abacus/data/assert';
import type { SimulationResult } from '@abacus/engine';

import { type AttackWords, GUN_WORDS } from '@/format/attackWords';
import { namesIn } from '@/format/names';
import type { NameOf } from '@/format/warnings';
import { picksOf } from '@/sample/picks';

import { library } from './library';

/** Names from the library, as the screens give them. */
export const libraryNameOf: NameOf = namesIn(library);

/** A shot of a run fought in full, as its panel shows it, opened on a graph of its own. */
export const shotPanelOf = (
  fight: SimulationResult,
  shot: number,
  words: AttackWords = GUN_WORDS,
) =>
  must(
    picksOf({
      fight,
      library,
      words,
      window: undefined,
      picked: { graph: 'g', bar: '', shot },
      onPick: () => undefined,
    })('g').panel,
    'No such shot',
  );
