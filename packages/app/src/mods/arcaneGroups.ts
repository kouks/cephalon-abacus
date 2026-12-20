import type { Module } from '@abacus/data/schema/module';

import { arcaneGives, type ArcaneMark } from './arcaneGives';
import { maxRankOf, pickableOf, type PickableOptions } from './pickable';

export type ArcaneGroup = {
  readonly mark: ArcaneMark;
  readonly title: string;
  readonly arcanes: readonly Module[];
};

/** What an arcane gives, in the dialog's order. */
const GROUPS: readonly Omit<ArcaneGroup, 'arcanes'>[] = [
  { mark: 'damage', title: 'Damage' },
  { mark: 'crit', title: 'Crit' },
  { mark: 'speed', title: 'Fire rate and reload' },
  { mark: 'extra', title: 'Multishot, statuses and extra hits' },
];

/** Whether a word of the title starts with the search: "reload", but not "at" for "rate". */
const isTitled = (title: string, search: string) =>
  ` ${title}`.toLowerCase().includes(` ${search.trim().toLowerCase()}`);

/**
 * The arcanes that fit the weapon and aren't on, by what they give, then by name (ABA-615): those a
 * search finds by name or text, and all of a group it finds by its title. An empty group is left out.
 */
export const arcaneGroupsOf = (
  options: Pick<PickableOptions, 'weapon' | 'modules' | 'equipped' | 'search'>,
): readonly ArcaneGroup[] => {
  const fitting = (search: string) =>
    pickableOf({ ...options, kind: 'arcane', search }).map(({ mod }) => mod);
  const all = fitting('');
  const found = new Set(fitting(options.search));
  return GROUPS.map(({ mark, title }) => ({
    mark,
    title,
    arcanes: all.filter(
      (mod) =>
        arcaneGives(mod, maxRankOf(mod)).mark === mark &&
        (found.has(mod) || isTitled(title, options.search)),
    ),
  })).filter(({ arcanes }) => arcanes.length > 0);
};
