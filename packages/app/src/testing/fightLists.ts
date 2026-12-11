import type { SimulationResult } from '@abacus/engine';

import { EVENT_KINDS } from '@/graphs/events';
import {
  damageCell,
  secondsCell,
  shareCell,
  type TableColumn,
  type TableRow,
  textCell,
} from '@/graphs/table';

import { eventsOf } from '@/sample/events';
import { rowsOf } from '@/sample/rows';

import { library } from './library';

/**
 * shortcut: the debuffs from the traced ticks, a fight's 200 unless it names its run; the tables
 * (ABA-193) build every list from the run's timeline.
 */

const statusName = (status: string) => library.statuses.get(status)?.name ?? status;

export const BUFF_COLUMNS: readonly TableColumn[] = [
  { id: 'buff', label: 'Buff', isRowHeader: true },
  { id: 'uptime', label: 'Uptime', isNumeric: true },
];

/** Each switch of the build, and the share of the fight it was on, as UptimeRow counts it. */
export const buffRowsOf = (fight: SimulationResult): readonly TableRow[] =>
  rowsOf(fight, ['buffs'], library).map(({ label, spans }) => {
    const on = spans.filter(({ share: stacks }) => stacks > 0);
    const time = on.reduce((sum, { t, until }) => sum + Math.min(until, fight.lasted) - t, 0);
    return { id: label, cells: { buff: textCell(label), uptime: shareCell(time / fight.lasted) } };
  });

export const DEBUFF_COLUMNS: readonly TableColumn[] = [
  { id: 'status', label: 'Status', isRowHeader: true },
  { id: 'ticks', label: 'Ticks', isNumeric: true },
  { id: 'damage', label: 'Damage', isNumeric: true },
];

/** Each status that ticked on the enemy: how often, and what it dealt. */
export const debuffRowsOf = ({ ticks }: SimulationResult): readonly TableRow[] =>
  [...new Set(ticks.map(({ status }) => status))].map((status) => {
    const of = ticks.filter((tick) => tick.status === status);
    return {
      id: status,
      cells: {
        status: textCell(statusName(status)),
        ticks: { text: String(of.length), sortBy: of.length },
        damage: damageCell(of.reduce((sum, tick) => sum + tick.damage * tick.share, 0)),
      },
    };
  });

export const EVENT_COLUMNS: readonly TableColumn[] = [
  { id: 'time', label: 'Time', isNumeric: true },
  { id: 'event', label: 'Event', isRowHeader: true },
  { id: 'lasts', label: 'Lasts', isNumeric: true },
];

export const eventRowsOf = (fight: SimulationResult): readonly TableRow[] =>
  eventsOf(fight).map(({ kind, t, until }, index) => ({
    id: `event-${String(index)}`,
    cells: {
      time: secondsCell(t),
      event: textCell(EVENT_KINDS[kind].one),
      lasts: until === undefined ? { text: '', sortBy: 0 } : secondsCell(until - t),
    },
  }));
