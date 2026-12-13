import type { HitTrace } from '@abacus/engine';

import { statusTypeOf } from '@/damage/damageIcons';
import { formatDamage, formatStat } from '@/format/numbers';
import type { NameOf } from '@/format/warnings';

import type { FactorTableProps } from './FactorTable/FactorTable';
import type { PelletGroup } from './pellets';
import { totalOf } from './shot';

const unique = (names: readonly string[]) => [...new Set(names)];

/** "inflicts Toxin and Heat", where the hits inflict anything. */
const inflicts = (statuses: readonly string[]) =>
  statuses.length > 0 ? [`inflicts ${statuses.join(' and ')}`] : [];

/** The extra hits a module spawned (BIBLE §13), a card for each module beside the pellets. */
export const extraGroupsOf = (extras: readonly HitTrace[], nameOf: NameOf): PelletGroup[] =>
  unique(extras.map(({ extraOf }) => extraOf?.name ?? '')).map((name, index) => {
    const hits = extras.filter(({ extraOf }) => (extraOf?.name ?? '') === name);
    const damage = hits.reduce((total, hit) => total + (hit.share ?? 1) * totalOf(hit), 0);
    const statuses = unique(
      hits.flatMap(({ procs }) => procs.filter(({ count }) => count > 0)).map((p) => p.status),
    );
    return {
      id: `extra-${String(index)}`,
      label: `Extra hit · ${name}`,
      detail: [`${formatDamage(damage)} damage`, ...inflicts(statuses.map(nameOf))].join(' · '),
      title: `An extra hit ${name} made`,
      isExtra: true,
      ...(hits.length > 1 && { many: `The ${formatStat(hits.length)} extra hits` }),
      hits,
    };
  });

/** The 0-damage extra hit a hook puts procs on, as a card and its table. */
export type Carrier = {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly table: FactorTableProps;
};

/**
 * The 0-damage extra hit a hook puts procs on (Primary Debilitate's, T-110), where the pellets have
 * any: the trace has its procs' DoTs, on the pellet, but not the hit, which deals nothing.
 */
export const carrierOf = (pellets: readonly HitTrace[], nameOf: NameOf): Carrier | undefined => {
  const dots = pellets.flatMap(({ dots: own }) =>
    own.filter((dot) => dot.extraFaction !== undefined),
  );
  if (dots.length === 0) return undefined;
  const statuses = unique(dots.map(({ status }) => status));
  const names = statuses.map(nameOf);
  const hooks = pellets.flatMap(({ hooks: own = [] }) => own);
  const by = unique(
    hooks.filter(({ fields }) => fields.includes('procs')).map(({ id }) => nameOf(id)),
  );
  const label = ['Extra hit', ...by].join(' · ');
  const zeros = statuses.map(() => '0');
  return {
    id: 'extra-procs',
    label,
    detail: ['0 damage', ...inflicts(names)].join(' · '),
    table: {
      kind: 'hit',
      title: `The extra hit${by.length > 0 ? ` ${by.join(', ')} made` : ''}`,
      columns: statuses.map((id, index) => ({
        id: statusTypeOf(names[index] ?? id) ?? id,
        label: names[index] ?? id,
      })),
      rows: [
        {
          name: 'Base damage',
          from: [
            `None: it carries the ${names.join(' and ')} proc, whose ticks count faction again`,
          ],
          cells: zeros.map((value) => ({ value })),
        },
      ],
      ones: [],
      totals: [{ label: 'One hit', cells: zeros, all: '0' }],
    },
  };
};
