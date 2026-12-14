import type { Library } from '@abacus/data/load/library';

import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import type { Build, Builds } from '@/shell/builds';
import { type comparedOf, withBaseline, withCompared } from '@/shell/compared';
import { defined } from '@/ui/props';

import { columnOf } from './columns';
import { type ById, type Entry, foughtOf } from './comparedAnswers';
import type { FightBuild } from './fightRows';

type Of = {
  readonly state: Builds;
  readonly library: Library;
  readonly compared: ReturnType<typeof comparedOf<Build>>;
  readonly entries: readonly Entry[];
  readonly evaluated: ById<Reply>;
  readonly gained: ById<GainsReply>;
  readonly fought: ById<FightReply>;
  /** Each Monte Carlo fight's median run, fought again in full. */
  readonly runs: ById<FightReply>;
  readonly isFightOutOfDate: boolean;
};

const isOlder = (answers: ById<unknown>, entries: readonly Entry[]) =>
  entries.some(({ id, scenario }) => {
    const answer = answers.get(id);
    return answer !== undefined && answer.scenario !== scenario;
  });

/** The run a build's graphs draw: its median run in Monte Carlo, its one fight in expected value. */
const runOf = (of: Of, id: string) => {
  const fight = foughtOf(of.fought.get(id));
  return fight?.spread === undefined ? fight : foughtOf(of.runs.get(id));
};

/** The Compare tab as the engine's answers so far show it: the sheet's columns and the fight's. */
export const comparedViewOf = (of: Of) => {
  const { state, library, compared, entries, isFightOutOfDate } = of;
  const columns = compared.map((entry, index) => {
    const { id } = entry.build;
    const scenario = entries[index]?.scenario ?? { ...state.shared, build: entry.build.build };
    const answers = {
      ...defined({
        reply: of.evaluated.get(id)?.reply,
        gains: of.gained.get(id)?.reply,
        fight: foughtOf(of.fought.get(id)),
      }),
      isFightOutOfDate,
    };
    return columnOf(entry, answers, { scenario, library });
  });
  const fights: readonly FightBuild[] = columns.map((column) => {
    const run = runOf(of, column.id);
    const spread = foughtOf(of.fought.get(column.id))?.spread;
    const name = [`${column.letter} · ${column.weapon}`, column.label].filter(Boolean).join(' · ');
    return { ...column, name, ...defined({ run, spread }) };
  });
  return {
    columns,
    fights,
    isStale: isOlder(of.evaluated, entries),
    isFightStale: isOlder(of.fought, entries),
  };
};

/** What the Compare tab changes: the baseline, the builds compared, and the tab shown. */
export const compareActionsOf = (state: Builds, onChange: (next: Builds) => void) => ({
  handleBaseline: (id: string) => {
    onChange(withBaseline(state, id));
  },
  handleOpen: (id: string) => {
    onChange({ ...state, selected: id });
  },
  handleToggle: (id: string, isCompared: boolean) => {
    onChange(withCompared(state, id, isCompared));
  },
});
