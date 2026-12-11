import { countsOf, groupRowsOf, showcaseModsOf } from '../showcase';
import type { FeaturesProps } from './Features';

/** The library's counts for the copy, and the showcase's mods and battle group. */
export const useFeatures = ({ library }: FeaturesProps) => ({
  counts: countsOf(library),
  mods: showcaseModsOf(library),
  group: groupRowsOf(library),
});
