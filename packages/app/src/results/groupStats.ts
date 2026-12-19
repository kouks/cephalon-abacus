import type { Library } from '@abacus/data/load/library';
import type { Role } from '@abacus/data/schema/enemy';
import type { Scenario } from '@abacus/data/schema/scenario';

import { healthOfKind, layoutIn } from '@/engine/groups';
import { formatDamage } from '@/format/numbers';
import { formedIn, kindCounts } from '@/target/group';
import { makeUpOf } from '@/target/roles';

import type { EnemyStat } from './results';

const LABELS: Readonly<Record<Role, string>> = {
  eximus: 'Eximus',
  heavy: 'Heavy',
  fodder: 'Others',
};

/** A battle group at its level: how many of each role, and every enemy's effective health added up (ABA-577). */
export const groupStatsOf = (scenario: Scenario, library: Library): readonly EnemyStat[] => {
  const group = formedIn(scenario);
  if (group === undefined) return [];
  const makeUp = makeUpOf(layoutIn(group, scenario.distance, library));
  const health = [...kindCounts(group)].reduce(
    (sum, [id, count]) => sum + count * (healthOfKind(scenario, id, library) ?? 0),
    0,
  );
  return [
    ...makeUp.map(({ role, count }) => ({ label: LABELS[role], value: formatDamage(count) })),
    { label: 'EHP', value: formatDamage(health), isEffective: true },
  ];
};
