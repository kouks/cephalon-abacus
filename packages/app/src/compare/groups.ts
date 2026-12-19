import { formatShare } from '@/format/numbers';
import type { Share } from '@/graphs/series';
import { CONDITIONS_TABS } from '@/shell/conditionsSummary';

import type { SheetBuild } from './columns';

const NONE = '—';

/**
 * A cell of a group's row: its words, for a share of the damage its bar, and whether it is being
 * worked out, as a mod's gain is while its build's gains are fought (ABA-462).
 */
export type GroupCell = {
  readonly text: string;
  readonly share?: number;
  readonly isPending?: boolean;
};

/** A gain being worked out where there is none yet: "—" is a mod the build hasn't. */
const WORKING = '…';

export type GroupRow = {
  readonly id: string;
  readonly label: string;
  /** A damage type under Damage, indented and smaller. */
  readonly isPart?: boolean;
  /** A source's swatch, before its name, and its bars' paint. */
  readonly swatch?: Pick<Share, 'color' | 'isHatched'>;
  readonly cells: readonly GroupCell[];
  /** It reads the same on every build: "Only what differs" hides it. */
  readonly isSame: boolean;
};

export type GroupId = 'kinds' | 'sources' | 'weapon' | 'mods' | 'conditions';

export type Group = {
  readonly id: GroupId;
  readonly title: string;
  readonly rows: readonly GroupRow[];
};

const isSame = (cells: readonly GroupCell[]) =>
  cells.every(({ text }) => text !== NONE && text === cells[0]?.text);

/** Every label of the lists, each new one after the one before it in its own list. */
const merged = (lists: readonly (readonly string[])[]) =>
  lists.reduce<readonly string[]>(
    (all, list) =>
      list.reduce<readonly string[]>((so, label, i) => {
        if (so.includes(label)) return so;
        const at = i === 0 ? 0 : so.indexOf(list[i - 1] ?? '') + 1;
        return [...so.slice(0, at), label, ...so.slice(at)];
      }, all),
    [],
  );

/** A battle group's kinds, in its roster's order: every build fights the same ones. */
const kindsOf = (builds: readonly SheetBuild[]): readonly GroupRow[] =>
  (builds.find(({ kinds }) => kinds !== undefined)?.kinds ?? []).map(({ id, name }) => {
    const timeOf = ({ kinds }: SheetBuild) => kinds?.find((kind) => kind.id === id)?.time;
    const cells = builds.map((build) => ({ text: timeOf(build) ?? NONE }));
    return { id, label: name, cells, isSame: false };
  });

const sourcesOf = (builds: readonly SheetBuild[]): readonly GroupRow[] => {
  const all = builds.flatMap(({ sources = [] }) => sources);
  return merged(builds.map(({ sources = [] }) => sources.map(({ id }) => id))).map((id) => {
    const first = all.find((share) => share.id === id);
    const cells = builds.map(({ sources }) => {
      const share = sources?.find((each) => each.id === id)?.value;
      return share === undefined ? { text: NONE } : { text: formatShare(share), share };
    });
    const swatch = {
      color: first?.color ?? '',
      ...(first?.isHatched === true && { isHatched: true }),
    };
    return { id, label: first?.label ?? id, swatch, cells, isSame: false };
  });
};

const weaponOf = (builds: readonly SheetBuild[]): readonly GroupRow[] =>
  merged(builds.map(({ stats = [] }) => stats.map(({ label }) => label))).map((label) => {
    const isPart = builds.some(({ stats }) => stats?.find((row) => row.label === label)?.isPart);
    const cells = builds.map(({ stats }) => ({
      text: stats?.find((row) => row.label === label)?.value ?? NONE,
    }));
    return { id: label, label, ...(isPart && { isPart }), cells, isSame: isSame(cells) };
  });

/** A row per mod any build has, those on more builds first, then by name. */
const modsOf = (builds: readonly SheetBuild[]): readonly GroupRow[] => {
  const names = [...new Set(builds.flatMap(({ mods }) => mods.map(({ name }) => name)))];
  const countOf = (name: string) =>
    builds.filter(({ mods }) => mods.some((m) => m.name === name)).length;
  const sorted = names.sort((a, b) => countOf(b) - countOf(a) || a.localeCompare(b));
  return sorted.map((name) => {
    const cells = builds.map(({ mods, isGainPending }) => {
      const mod = mods.find((each) => each.name === name);
      if (mod === undefined) return { text: NONE };
      const isPending = isGainPending === true;
      return { text: mod.gain ?? (isPending ? WORKING : ''), ...(isPending && { isPending }) };
    });
    return { id: name, label: name, cells, isSame: countOf(name) === builds.length };
  });
};

const conditionsOf = (builds: readonly SheetBuild[]): readonly GroupRow[] =>
  CONDITIONS_TABS.map(({ id, label }) => {
    const cells = builds.map(({ conditions }) => ({ text: conditions[id] }));
    return { id, label, cells, isSame: isSame(cells) };
  });

/** A battle group's times by kind, where the builds fought one. */
const kindGroups = (builds: readonly SheetBuild[]): readonly Group[] => {
  const rows = kindsOf(builds);
  return rows.length === 0 ? [] : [{ id: 'kinds', title: 'Time to kill by kind', rows }];
};

/** The groups under the fight, each a row per thing that may differ between the builds. */
export const groupsOf = (builds: readonly SheetBuild[]): readonly Group[] => [
  ...kindGroups(builds),
  { id: 'sources', title: 'Damage by source', rows: sourcesOf(builds) },
  { id: 'weapon', title: 'Weapon', rows: weaponOf(builds) },
  { id: 'mods', title: 'Mods', rows: modsOf(builds) },
  { id: 'conditions', title: 'Fight conditions', rows: conditionsOf(builds) },
];

/** What a group's numbers are, beside its title. */
const LEADS: Partial<Record<GroupId, string>> = {
  kinds: 'The median, as the target',
  mods: 'What each adds to DPS',
};

/** What a group says beside its title, and the rows it shows, all of them or those that differ. */
export const shownOf = ({ id, rows }: Group, isOnlyDiffering: boolean) => {
  const lead = LEADS[id] === undefined ? [] : [LEADS[id]];
  const same = rows.filter((row) => row.isSame).length;
  if (!isOnlyDiffering || id === 'sources' || same === 0) {
    return { note: lead.join(''), rows };
  }
  const count =
    same === rows.length ? 'The same on every build' : `${String(same)} the same on every build`;
  const modsCount = same === rows.length ? 'All on every build' : `${String(same)} on every build`;
  return {
    note: [...lead, id === 'mods' ? modsCount : count].join(' · '),
    rows: rows.filter((row) => !row.isSame),
  };
};
