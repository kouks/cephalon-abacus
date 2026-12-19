import type { SimulationResult } from '@abacus/engine';

import type { Range } from '@/graphs/time';
import { theme } from '@/theme/Theme.css';

import { inSteps } from './dealtIn';
import { firedAt } from './foes';

/** What a group's fight reached, as its parts are named and coloured: the target, and every other enemy. */
export const REACHED = [
  { id: 'asTarget', label: 'The target', color: theme.color.text.secondary },
  { id: 'splash', label: 'Splash', color: theme.color.line.control },
] as const;

type Taken = { readonly direct: number; readonly dot: number };

/** The steps of a group's fight, each with the enemy its shots were fired at: what one kills next, it splashed. */
const stepsOf = ({ timeline, series }: SimulationResult) => {
  const { group } = timeline;
  return group === undefined
    ? []
    : series.direct.map((_, at) => ({ at, target: firedAt(group, at * series.step) }));
};

/** What each step's hits dealt the target, and the others, overkill out: the parts of the Damage graph's bars (ABA-600). */
export const reachedParts = (fight: SimulationResult) => {
  const { enemies = [] } = fight.timeline.group ?? {};
  const asTarget = stepsOf(fight).map(
    ({ at, target = 0 }) => enemies[target]?.dealt.direct[at] ?? 0,
  );
  const splash = asTarget.map((value, at) => Math.max((fight.series.direct[at] ?? 0) - value, 0));
  const steps = { asTarget, splash };
  return REACHED.map(({ id, label, color }) => ({ key: id, label, color, values: steps[id] }));
};

/** What each enemy of a group took in a range, direct and DoT, as the target and as splash (ABA-600). */
export const reachedIn = (fight: SimulationResult, range: Range) => {
  const steps = stepsOf(fight).filter(({ at }) => inSteps(at * fight.series.step, range, fight));
  return (fight.timeline.group?.enemies ?? []).map(({ dealt }, index) => {
    const takenIn = (isTarget: boolean): Taken => {
      const own = steps.filter(({ target }) => (target === index) === isTarget);
      const sumOf = (values: readonly number[]) =>
        own.reduce((sum, { at }) => sum + (values[at] ?? 0), 0);
      return { direct: sumOf(dealt.direct), dot: sumOf(dealt.dot) };
    };
    return { asTarget: takenIn(true), splash: takenIn(false) };
  });
};
