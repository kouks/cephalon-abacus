import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import { scenarioSchema } from '@abacus/data/schema/scenario';
import type { Progress } from '@abacus/engine';
import { evaluate, fightDps, simulate, simulateRuns } from '@abacus/engine';

import { catalogOf } from './catalog';
import { gainScenarios, gainsFrom } from './gains';
import type {
  DpsReply,
  FightReply,
  GainsReply,
  LibraryRequest,
  Problem,
  Reply,
  Response,
  RunsReply,
} from './protocol';

/** The answer to a scenario: what `run` makes of it once it is checked, or the problem. */
const answer = <Answer>(
  scenario: unknown,
  run: (checked: Scenario) => Answer,
): Answer | Problem => {
  const parsed = scenarioSchema.safeParse(scenario);
  if (!parsed.success) {
    const problems = parsed.error.issues.map(
      ({ path, message }) => `${path.join('.') || 'scenario'}: ${message}`,
    );
    return { status: 'invalid', problems };
  }
  try {
    return run(parsed.data);
  } catch (error) {
    return { status: 'failed', message: error instanceof Error ? error.message : String(error) };
  }
};

const fought = (scenario: Scenario, library: Library): DpsReply => ({
  status: 'fought',
  totals: fightDps(scenario, library),
});

/**
 * The gains of a build, every fight in turn on this thread: what the pool fights side by side
 * (`engine.gains`), for tests and stories.
 */
export const gainsOf = (scenario: unknown, library: Library): GainsReply =>
  answer(scenario, (checked) =>
    gainsFrom(gainScenarios(checked).map((each) => fought(each, library))),
  );

/** A request's response. A fight tells `onProgress` how its Monte Carlo runs go first. */
export const handleRequest = (
  request: LibraryRequest,
  library: Library,
  onProgress?: Progress,
): Response => {
  const { kind, id } = request;
  if (kind === 'catalog') return { kind, id, catalog: catalogOf(library) };
  if (kind === 'library') return { kind, id, library };
  if (kind === 'dps') {
    return { kind, id, reply: answer(request.scenario, (checked) => fought(checked, library)) };
  }
  if (kind === 'runs') {
    const { from, to } = request;
    const reply: RunsReply = answer(request.scenario, (checked) => ({
      status: 'ran',
      part: simulateRuns(checked, library, { from, to }),
    }));
    return { kind, id, reply };
  }
  if (kind === 'evaluate') {
    const reply: Reply = answer(request.scenario, (checked) => ({
      status: 'evaluated',
      result: evaluate(checked, library),
    }));
    return { kind, id, reply };
  }
  const reply: FightReply = answer(request.scenario, (checked) => ({
    status: 'simulated',
    result: simulate(checked, library, { onProgress }),
  }));
  return { kind, id, reply };
};
