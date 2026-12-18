import { scenarioSchema } from '@abacus/data/schema/scenario';
import type { Progress } from '@abacus/engine';
import { runsOf as runsFor } from '@abacus/engine';

import type { Engine } from './connectEngine';

type Ask<Answer> = (scenario: unknown, index: number) => Promise<Answer | undefined>;

/**
 * A list's answers, each asked once the one before is in: the engine's own calls answer the newest
 * request alone, so six at once would answer one. A newer list stops an older one between its
 * asks, and the older resolves to undefined, as it does where one of its asks does.
 */
const inTurn = <Answer>(ask: Ask<Answer>) => {
  let latest = 0;
  return (scenarios: readonly unknown[]): Promise<readonly Answer[] | undefined> => {
    latest += 1;
    const mine = latest;
    const from = async (
      index: number,
      answers: readonly Answer[],
    ): Promise<readonly Answer[] | undefined> => {
      if (index >= scenarios.length) return answers;
      const answer = await ask(scenarios[index], index);
      if (answer === undefined || mine !== latest) return undefined;
      return from(index + 1, [...answers, answer]);
    };
    return from(0, []);
  };
};

/** What of a scenario says how many runs its fight has, the rest of it let by. */
const runsSchema = scenarioSchema
  .unwrap()
  .pick({ mode: true, runs: true, run: true, group: true })
  .loose();

/** How many runs a fight of the scenario counts in its progress: one where it isn't Monte Carlo. */
const runsOf = (scenario: unknown) => {
  const parsed = runsSchema.safeParse(scenario);
  if (!parsed.success || parsed.data.mode !== 'montecarlo') return 1;
  return parsed.data.run === undefined ? runsFor(parsed.data) : 1;
};

const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);

/** Each fight in turn, its runs told on from those of the fights before it, out of all of them. */
const fightsOn = (engine: Engine) => {
  let told: { readonly totals: readonly number[]; readonly onProgress?: Progress } = { totals: [] };
  const fight = inTurn(async (scenario, index) => {
    const { totals, onProgress } = told;
    const before = sum(totals.slice(0, index));
    const total = sum(totals);
    const reply = await engine.simulate(scenario, (done) => onProgress?.(before + done, total));
    if (reply !== undefined) onProgress?.(before + (totals[index] ?? 0), total);
    return reply;
  });
  return (scenarios: readonly unknown[], onProgress?: Progress) => {
    told = { totals: scenarios.map(runsOf), ...(onProgress !== undefined && { onProgress }) };
    return fight(scenarios);
  };
};

/**
 * The engine's answers for several builds at once, for a comparison (ABA-406): each scenario's
 * evaluation, gains, fight and one run of it fought again in full, in the order given. A newer
 * comparison replaces an older one; a fight the engine kept isn't fought again (`keptFights`);
 * the fights' progress counts the runs of them all.
 */
export const comparingOn = (engine: Engine) => ({
  evaluate: inTurn((scenario) => engine.evaluate(scenario)),
  gains: inTurn((scenario) => engine.gains(scenario)),
  simulate: fightsOn(engine),
  sampleRun: inTurn((scenario) => engine.sampleRun(scenario)),
});

export type Comparing = ReturnType<typeof comparingOn>;
