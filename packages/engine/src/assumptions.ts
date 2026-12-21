import { ON_ARCANES } from './assumptions/onArcanes';
import { ON_GROUPS } from './assumptions/onGroups';
import { ON_HITS } from './assumptions/onHits';
import { ON_MELEE } from './assumptions/onMelee';
import { ON_TICKS } from './assumptions/onTicks';

export type { Assumption } from './assumptions/assumption';

/** Every rule the wiki doesn't settle that the engine reads, each added by the ticket that needs it. */
export const ASSUMPTIONS = { ...ON_HITS, ...ON_TICKS, ...ON_ARCANES, ...ON_GROUPS, ...ON_MELEE };

export type AssumptionName = keyof typeof ASSUMPTIONS;

export type Assumptions = Readonly<Record<AssumptionName, boolean>>;

/** Every assumption's name, in the list's order. */
export const NAMES = Object.keys(ASSUMPTIONS) as readonly AssumptionName[];

/** Each flag at its default. */
export const DEFAULT_ASSUMPTIONS = Object.fromEntries(
  NAMES.map((name) => [name, ASSUMPTIONS[name].default]),
) as Assumptions;

const isWhole = (assumptions: Partial<Assumptions>): assumptions is Assumptions =>
  NAMES.every((name) => Object.hasOwn(assumptions, name));

/** With their defaults; a whole set as it is, so that one `watched` gives still sees each read. */
export const settledOf = (assumptions: Partial<Assumptions>): Assumptions =>
  isWhole(assumptions) ? assumptions : { ...DEFAULT_ASSUMPTIONS, ...assumptions };

/**
 * The assumptions with their defaults, and the names of those the engine has read since, in the
 * list's order: what a result rests on (ABA-287). Each rule reads its flag only where it applies.
 */
export const watched = (assumptions: Partial<Assumptions>) => {
  const read = new Set<string>();
  const all: Assumptions = new Proxy(settledOf(assumptions), {
    get: (target, name) => {
      if (typeof name === 'string') read.add(name);
      return Reflect.get(target, name) as unknown;
    },
  });
  return { all, read: (): readonly AssumptionName[] => NAMES.filter((name) => read.has(name)) };
};
