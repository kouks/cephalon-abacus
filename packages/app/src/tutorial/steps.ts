/** The tutorial's parts, in order, each some of its steps. */
export const PARTS = [
  'Target',
  'Mods',
  'Fight conditions',
  'The run',
  'Reading the fight',
] as const;

/** What the steps read of the build and its fight, to tell whether they are done. */
export type Seen = {
  /** How many mods are on, the exilus with them. */
  readonly mods: number;
  readonly hasArcane: boolean;
  /** Whether the Conditionals tab has a row to set: without one, there is nothing to do. */
  readonly hasConditionals: boolean;
  /** Whether any starts other than as a new build has it. */
  readonly isConditionalSet: boolean;
  readonly hasBuff: boolean;
  readonly isMonteCarlo: boolean;
  /** Whether a Monte Carlo fight of the build as it is now is in. */
  readonly hasRuns: boolean;
};

export type Step = {
  readonly part: (typeof PARTS)[number];
  readonly title: string;
  readonly text: string;
  /** Whether it is done. Absent: it is there to read, and Next passes it. */
  readonly isMet?: (seen: Seen) => boolean;
  /** Where there is nothing to do it with: what it says instead, to read. */
  readonly without?: { readonly isSo: (seen: Seen) => boolean; readonly text: string };
};

/** Done by the screen, not by the build: until it is read (ABA-624), Skip step alone passes it. */
const NOT_READ = () => false;

const isExpected = ({ isMonteCarlo }: Seen) => !isMonteCarlo;

/** A whole build, step by step, on the visitor's own weapon (ABA-621). */
export const STEPS: readonly Step[] = [
  {
    part: 'Target',
    title: 'Pick a target',
    text: 'Press the target’s name, pick an enemy and set its level. Every number on the screen is against this target.',
    isMet: NOT_READ,
  },
  {
    part: 'Target',
    title: 'The numbers',
    text: 'DPS, DoT DPS and time to kill come from simulated fights of your weapon against the target. Where they say Waits for Run, press Run.',
  },
  {
    part: 'Mods',
    title: 'Add a mod',
    text: 'Press a slot, then pick a mod from the list under the slots. Or drag one in.',
    isMet: ({ mods }) => mods > 0,
  },
  {
    part: 'Mods',
    title: 'Four more',
    text: 'Search by a mod’s name or by what it does. Each card on the build shows what it adds to DPS.',
    isMet: ({ mods }) => mods >= 5,
  },
  {
    part: 'Mods',
    title: 'Add an arcane',
    text: 'Press the arcane slot and pick one. Its hexagon shows what it gives at full stacks.',
    isMet: ({ hasArcane }) => hasArcane,
  },
  {
    part: 'Fight conditions',
    title: 'Set a conditional',
    text: 'Stacks and on-kill effects start the fight as you set them, and the fight earns the rest. Open Conditionals and change one.',
    isMet: ({ isConditionalSet }) => isConditionalSet,
    without: {
      isSo: ({ hasConditionals }) => !hasConditionals,
      text: 'Nothing on this build waits for a condition. A mod or an arcane that does will be listed under Conditionals.',
    },
  },
  {
    part: 'Fight conditions',
    title: 'Add a buff',
    text: 'Warframe abilities and squad mates buff the weapon; debuffs go on the enemy. Open Buffs and debuffs and tick one.',
    isMet: ({ hasBuff }) => hasBuff,
  },
  {
    part: 'The run',
    title: 'Run it as Monte Carlo',
    text: 'Expected value is one average fight. Monte Carlo rolls every crit and status, run after run. With Monte Carlo picked, press Run.',
    isMet: ({ hasRuns }) => hasRuns,
  },
  {
    part: 'The run',
    title: 'Read the result',
    text: 'DPS and time to kill are the median run’s. The strip under each is the range most runs fell in.',
    without: {
      isSo: isExpected,
      text: 'Expected value is one average fight, so each number is that fight’s. Monte Carlo shows the range its runs fell in.',
    },
  },
  {
    part: 'Reading the fight',
    title: 'Pick a run',
    text: 'Each bar counts the runs that ended alike, the best on the left. Click a bar to open one of its runs.',
    isMet: NOT_READ,
    without: {
      isSo: isExpected,
      text: 'Expected value is one fight, so there is no run to pick. Monte Carlo draws its runs as bars here, each opening one of them.',
    },
  },
  {
    part: 'Reading the fight',
    title: 'Graphs',
    text: 'Bars are the damage of each moment, coloured by crit tier. The line is the enemy’s health. Drag across a graph to look at one stretch, or click a bar for its shot and every factor behind it.',
  },
  {
    part: 'Reading the fight',
    title: 'Timeline',
    text: 'A lane for each thing over time: shots and reloads, each status on the enemy, each stack you hold.',
  },
  {
    part: 'Reading the fight',
    title: 'Events',
    text: 'Every shot and tick, in order. Open a shot to see each hit in it.',
    isMet: NOT_READ,
  },
];
