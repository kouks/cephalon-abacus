import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { Player } from '@abacus/data/schema/player';
import type { Scenario } from '@abacus/data/schema/scenario';

import { numberOrNone } from '@/combat/combatFields';
import type { NumberFieldProps } from '@/ui/NumberField/NumberField';
import { defined } from '@/ui/props';

import { givesWords, isStackedReader, playerNoteOf, readerOf } from './playerStats';

/**
 * A module in the build whose stacks each read the player's energy, with its field (ABA-315):
 * Secondary Surge, whose casts each count what they leave (T-118). The Warframe's other stats are
 * its tab's (ABA-356).
 */
export type PlayerReader = {
  readonly moduleId: string;
  readonly name: string;
  /** "reads your energy": its row's words, where it has no switch. */
  readonly reads: string;
  readonly fields: readonly (NumberFieldProps & { readonly key: string })[];
  /** Under its name: "A cast adds 0.5% of your energy: 1.75x at 150". */
  readonly note?: string;
};

type ReadersOptions = {
  readonly library: Library;
  readonly scenario: Scenario;
  readonly onChange: (player: Player) => void;
};

/** The energy its casts leave, the max energy until set apart, and at most it (Pavel, 13 Dec 2026). */
const meanField = (module: Module, player: Player, onChange: ReadersOptions['onChange']) => {
  const reader = readerOf(module, 'energy');
  const amount = player.energy ?? player.maxEnergy ?? 0;
  return {
    key: 'energy',
    label: 'Mean energy left',
    value: amount,
    minValue: 0,
    ...defined({
      maxValue: player.maxEnergy === 0 ? undefined : player.maxEnergy,
      description: reader === undefined ? undefined : givesWords(reader, amount),
    }),
    onChange: numberOrNone((energy) => {
      onChange({ ...player, energy: energy ?? player.maxEnergy ?? 0 });
    }),
  };
};

/** Each module in the build whose stacks read the energy, with its field. */
export const playerReadersOf = ({
  library,
  scenario,
  onChange,
}: ReadersOptions): readonly PlayerReader[] => {
  const player = scenario.build.player ?? {};
  return scenario.build.modules.flatMap(({ moduleId }) => {
    const module = library.modules.get(moduleId);
    if (module === undefined || !isStackedReader(module)) return [];
    return [
      {
        moduleId,
        name: module.name,
        reads: 'reads your energy',
        fields: [meanField(module, player, onChange)],
        ...defined({ note: playerNoteOf(module, player) }),
      },
    ];
  });
};
