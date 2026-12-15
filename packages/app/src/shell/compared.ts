/** The most builds compared at once: one for each build colour (ABA-405). */
export const MOST_COMPARED = 6;

/** The fewest, where there are as many builds. */
export const LEAST_COMPARED = 2;

/**
 * The builds the Compare tab compares, by id, each with the colour it took when it joined, 0 to 5,
 * which it keeps until it leaves; and the baseline, where the player picked one.
 */
export type Compared = {
  readonly colours: Readonly<Record<string, number>>;
  readonly baseline?: string;
};

type Comparing = {
  readonly builds: readonly { readonly id: string }[];
  readonly compared?: Compared;
};

/** What is compared, or, in state kept before there was a choice, the first six builds. */
const comparedIn = ({ builds, compared }: Comparing): Compared =>
  compared ?? {
    colours: Object.fromEntries(builds.slice(0, MOST_COMPARED).map(({ id }, i) => [id, i])),
  };

const COLOURS = Array.from({ length: MOST_COMPARED }, (_, i) => i);

const joined = ({ colours, baseline }: Compared, id: string): Compared => {
  const taken = Object.values(colours);
  const colour = COLOURS.find((each) => !taken.includes(each)) ?? 0;
  return { colours: { ...colours, [id]: colour }, ...(baseline !== undefined && { baseline }) };
};

const without = ({ colours, baseline }: Compared, id: string): Compared => ({
  colours: Object.fromEntries(Object.entries(colours).filter(([each]) => each !== id)),
  ...(baseline !== undefined && baseline !== id && { baseline }),
});

const countOf = ({ colours }: Compared) => Object.keys(colours).length;

/** The compared builds in tab order, each with its place among all builds and its colour. */
export const comparedOf = <B extends { readonly id: string }>(state: {
  readonly builds: readonly B[];
  readonly compared?: Compared;
}) => {
  const { colours } = comparedIn(state);
  return state.builds.flatMap((build, index) => {
    const colour = colours[build.id];
    return colour === undefined ? [] : [{ build, index, colour }];
  });
};

/** The build every other is measured against: the one picked, or the first compared. */
export const baselineOf = <B extends { readonly id: string }>(state: {
  readonly builds: readonly B[];
  readonly compared?: Compared;
}) => {
  const all = comparedOf(state);
  const picked = comparedIn(state).baseline;
  return all.find(({ build }) => build.id === picked) ?? all[0];
};

/** Can this build be ticked or unticked: not past six, and not under two. */
export const canToggle = (state: Comparing, id: string) => {
  const compared = comparedIn(state);
  const count = countOf(compared);
  return id in compared.colours ? count > LEAST_COMPARED : count < MOST_COMPARED;
};

/** The state with a build compared or not, where it can be. */
export const withCompared = <S extends Comparing>(state: S, id: string, isCompared: boolean): S => {
  const compared = comparedIn(state);
  if (isCompared === id in compared.colours || !canToggle(state, id)) return state;
  return { ...state, compared: isCompared ? joined(compared, id) : without(compared, id) };
};

/** The state with this compared build as the baseline. */
export const withBaseline = <S extends Comparing>(state: S, id: string): S => {
  const compared = comparedIn(state);
  return id in compared.colours ? { ...state, compared: { ...compared, baseline: id } } : state;
};

/** A new build, last, joins while fewer than six are compared. */
export const joining = <S extends Comparing>(before: Comparing, after: S, id: string): S => {
  const compared = comparedIn(before);
  return {
    ...after,
    compared: countOf(compared) < MOST_COMPARED ? joined(compared, id) : compared,
  };
};

/**
 * A build removed leaves; where one is left compared, the build after it in tab order joins, or
 * the first not compared before it.
 */
export const leaving = <S extends Comparing>(before: Comparing, after: S, id: string): S => {
  const compared = without(comparedIn(before), id);
  const at = before.builds.findIndex((build) => build.id === id);
  const order = [...after.builds.slice(at), ...after.builds.slice(0, at)];
  const next = order.find((build) => !(build.id in compared.colours));
  const isShort = countOf(compared) < LEAST_COMPARED && next !== undefined;
  return { ...after, compared: isShort ? joined(compared, next.id) : compared };
};

/** What was kept, without builds that are gone, or none where too few are left: the first six. */
export const keptCompared = ({ builds, compared }: Comparing): Compared | undefined => {
  if (compared === undefined) return undefined;
  const ids = new Set(builds.map(({ id }) => id));
  const colours = Object.entries(compared.colours).filter(([id]) => ids.has(id));
  if (colours.length < Math.min(LEAST_COMPARED, ids.size)) return undefined;
  const { baseline } = compared;
  const isKept = colours.some(([id]) => id === baseline);
  return {
    colours: Object.fromEntries(colours),
    ...(isKept && baseline !== undefined && { baseline }),
  };
};

/**
 * The compared builds under new ids, as a link's builds are numbered (ABA-417): their colours, and
 * the baseline where the player picked one.
 */
export const renumbered = (state: Comparing, ids: ReadonlyMap<string, string>): Compared => {
  const picked = state.compared?.baseline;
  const baseline = picked === undefined ? undefined : ids.get(picked);
  const colours = comparedOf(state).flatMap(({ build, colour }) => {
    const id = ids.get(build.id);
    return id === undefined ? [] : [[id, colour] as const];
  });
  return { colours: Object.fromEntries(colours), ...(baseline !== undefined && { baseline }) };
};
