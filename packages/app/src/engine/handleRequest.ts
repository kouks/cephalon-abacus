import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import { scenarioSchema } from '@abacus/data/schema/scenario';
import type { Progress } from '@abacus/engine';
import { evaluate, simulate } from '@abacus/engine';

import { catalogOf } from './catalog';
import type { FightReply, Problem, Reply, Request, Response } from './protocol';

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

/** A request's response. A fight tells `onProgress` how its Monte Carlo runs go first. */
export const handleRequest = (
  request: Request,
  library: Library,
  onProgress?: Progress,
): Response => {
  const { kind, id } = request;
  if (kind === 'catalog') return { kind, id, catalog: catalogOf(library) };
  if (kind === 'library') return { kind, id, library };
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
