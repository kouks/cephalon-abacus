import { roleOf } from '@abacus/data/schema/enemy';
import type { RosterEntry } from '@abacus/data/schema/group';
import { MOST_IN_GROUP } from '@abacus/data/schema/group';

import { numberOrNone } from '@/combat/combatFields';
import { healthOfKind } from '@/engine/groups';
import { formatDamage, formatShare } from '@/format/numbers';
import { enemiesOf } from '@/results/targetWords';

import { type GroupContext, isShareWhole, kindCounts, totalsOf, withGroup } from './group';
import { missionOf } from './missions';
import { isClem } from './target';

/** A group's roster with what each kind comes to and what kills one, the kinds a mission estimates, and how a change is written. */
export const rosterOf = ({ group, scenario, library, onChange }: GroupContext) => ({
  group,
  library,
  estimates: new Set(
    missionOf(scenario)?.group.roster.flatMap(({ id, isEstimate }) => (isEstimate ? [id] : [])),
  ),
  counts: kindCounts(group),
  healths: new Map(group.roster.map(({ id }) => [id, healthOfKind(scenario, id, library)])),
  write: (roster: readonly RosterEntry[]) =>
    onChange(withGroup(scenario, { ...group, roster }, library)),
});

type Roster = ReturnType<typeof rosterOf>;

const healthWords = (health: number | undefined) =>
  health === undefined ? '' : `EHP ${formatDamage(health)}`;

/** A kind's share and count: typing the one empties the other, and the count then shows, muted, what the share comes to. */
const amountFields = ({ group, counts, write }: Roster, entry: RosterEntry, name: string) => {
  const { id } = entry;
  const isShared = 'share' in entry;
  const count = counts.get(id) ?? 0;
  const isEmpty = isShared && count === 0 && totalsOf(group).fixed <= group.count;
  const put = (next: RosterEntry) =>
    write(group.roster.map((each) => (each === entry ? next : each)));
  return {
    share: {
      label: `Share of ${name}`,
      value: isShared ? entry.share : Number.NaN,
      placeholder: '%',
      minValue: 0.001,
      maxValue: 1,
      onChange: numberOrNone((share) => {
        if (share !== undefined) put({ id, share });
      }),
    },
    count: {
      label: `Count of ${name}`,
      value: isShared ? Number.NaN : entry.count,
      ...(isShared && { placeholder: String(count) }),
      ...(isEmpty && { errorMessage: 'Comes to no enemies' }),
      minValue: 1,
      maxValue: MOST_IN_GROUP,
      onChange: numberOrNone((next) => {
        if (next !== undefined) put({ id, count: next });
      }),
    },
  };
};

/** Each kind of the roster: its role, name and effective health, whether its share is an estimate, its share or count, and a button that takes it out. */
export const kindRows = (roster: Roster) => {
  const { group, library, healths, estimates, write } = roster;
  return group.roster.map((entry) => {
    const enemy = library.enemies.get(entry.id);
    const name = enemy?.name ?? entry.id;
    return {
      id: entry.id,
      name,
      role: enemy === undefined ? 'fodder' : roleOf(enemy),
      health: healthWords(healths.get(entry.id)),
      isEstimate: estimates.has(entry.id),
      ...amountFields(roster, entry, name),
      remove: {
        label: `Remove ${name}`,
        onPress: () => write(group.roster.filter((each) => each !== entry)),
      },
    };
  });
};

/** What the roster comes to: the group's size and effective health, and its shares and counts added up. */
export const totalRow = ({ group, counts, healths }: Roster) => {
  const { share } = totalsOf(group);
  const kinds = [...counts];
  const health = kinds.reduce((sum, [id, count]) => sum + count * (healths.get(id) ?? 0), 0);
  return {
    enemies: enemiesOf(group.count),
    health: healthWords(health),
    share: share === undefined ? '' : formatShare(share),
    isWhole: isShareWhole(group),
    count: kinds.reduce((sum, [, count]) => sum + count, 0),
  };
};

/** A search of every enemy the roster hasn't, by faction: the first takes the whole group, any other a count of 1. */
export const addField = ({ group, library, write }: Roster) => {
  const there = new Set(group.roster.map(({ id }) => id));
  const options = [...library.factions.values()].flatMap(({ id: faction, name: section }) =>
    [...library.enemies.values()]
      .filter((enemy) => enemy.faction === faction && !there.has(enemy.id) && !isClem(enemy.id))
      .map((enemy) => ({ id: enemy.id, label: enemy.name, section, role: roleOf(enemy) }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  );
  return {
    label: 'Add an enemy',
    isLabelHidden: true,
    placeholder: 'Add an enemy',
    value: null,
    options,
    onChange: (id: string) =>
      write([...group.roster, there.size === 0 ? { id, share: 1 } : { id, count: 1 }]),
  };
};
