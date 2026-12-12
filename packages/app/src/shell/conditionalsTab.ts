import type { Conditionals } from '@abacus/data/schema/conditionals';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { HitTrace } from '@abacus/engine';

import { isSpentIn } from '@/conditions/conditionals';
import { killRateOf } from '@/conditions/killRate';
import { playerReadersOf } from '@/conditions/playerReaders';
import { statusNotesOf } from '@/conditions/statusNotes';
import { defined } from '@/ui/props';

import type { ConditionsSectionProps } from './ConditionsSection/ConditionsSection';

/** Writes settings into the build shown. */
export type Write = (next: Partial<Scenario['build']>) => void;

/** The Conditionals tab's: the switches, the player's stats and the statuses modules read. */
export const conditionalsOf = (
  props: ConditionsSectionProps,
  hit: HitTrace | undefined,
  { write, onSetStatuses }: { readonly write: Write; readonly onSetStatuses: () => void },
) => {
  const { library, scenario } = props;
  const { build } = props.build;
  const switches = hit?.switches ?? [];
  return {
    switches,
    conditionals: build.conditionals,
    isAiming: build.aiming !== undefined && build.aiming !== false,
    onChange: (conditionals: Conditionals) => {
      write({ conditionals });
    },
    ...killRateOf({ switches, scenario, onChange: props.onScenarioChange }),
    statusNotes: statusNotesOf({ library, scenario, ...defined({ hit }) }),
    onSetStatuses,
    readers: playerReadersOf({
      library,
      scenario,
      switches,
      onChange: (player) => {
        write({ player });
      },
    }),
    isSpent: isSpentIn(library),
  };
};
