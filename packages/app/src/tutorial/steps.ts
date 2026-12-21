import { marked as on } from './page';
import type { Seen, Step } from './step';

/** A tab, by its id. */
const tab = (id: string) => `[role="tab"][data-key="${id}"]`;

const isExpected = ({ isMonteCarlo }: Seen) => !isMonteCarlo;

/** What a first-time visitor is offered, before any step (ABA-627, ABA-648). */
export const OFFER = {
  title: 'First build',
  text: 'Set a target, mod your weapon, set up the fight, run it and read the result. About five minutes.',
} as const;

/** A whole build, step by step, on the visitor's own weapon (ABA-621). */
export const STEPS: readonly Step[] = [
  {
    part: 'Target',
    title: 'Pick a target',
    text: 'Press the target’s name, pick an enemy and set its level. Every number on the screen is against this target.',
    ring: [on('target')],
    isMet: ({ targetDialog }) => targetDialog === 'gone',
  },
  {
    part: 'Target',
    title: 'The numbers',
    text: 'DPS, DoT DPS and time to kill come from simulated fights of your weapon against the target. Where they say Waits for Run, press Run.',
    ring: [on('results')],
  },
  {
    part: 'Mods',
    title: 'Add a mod',
    text: 'Press a slot, then pick a mod from the list under the slots. Or drag one in.',
    ring: [on('mods')],
    isMet: ({ mods }) => mods > 0,
  },
  {
    part: 'Mods',
    title: 'Four more',
    text: 'Search by a mod’s name or by what it does. Each card on the build shows what it adds to DPS.',
    ring: [on('mod-search'), on('mods')],
    isMet: ({ mods }) => mods >= 5,
  },
  {
    part: 'Mods',
    title: 'Add an arcane',
    text: 'Press the arcane slot and pick one. Its hexagon shows what it gives at full stacks.',
    ring: [on('arcane')],
    isMet: ({ hasArcane }) => hasArcane,
  },
  {
    part: 'Fight conditions',
    title: 'Set a conditional',
    text: 'Stacks and on-kill effects start the fight as you set them, and the fight earns the rest. Open Conditionals and change one.',
    ring: [on('conditional'), tab('conditionals'), on('conditionals')],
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
    ring: [on('buff-list'), tab('buffs'), on('buffs')],
    isMet: ({ hasBuff }) => hasBuff,
  },
  {
    part: 'The run',
    title: 'Run it as Monte Carlo',
    text: 'Expected value is one average fight. Monte Carlo rolls every crit and status, run after run. With Monte Carlo picked, press Run.',
    ring: [`${on('run')} > button`, `${on('run')} [role="radiogroup"]`],
    isMet: ({ hasRuns }) => hasRuns,
  },
  {
    part: 'The run',
    title: 'Read the result',
    text: 'DPS and time to kill are the median run’s. The strip under each is the range most runs fell in.',
    ring: [on('results')],
    without: {
      isSo: isExpected,
      text: 'Expected value is one average fight, so each number is that fight’s. Monte Carlo shows the range its runs fell in.',
    },
  },
  {
    part: 'Reading the fight',
    title: 'Pick a run',
    text: 'Each bar counts the runs that ended alike, the best on the left. Click a bar to open one of its runs.',
    ring: [on('histogram'), on('runs')],
    isMet: ({ pickedRun }) => pickedRun !== 'unseen',
    without: {
      isSo: isExpected,
      text: 'Expected value is one fight, so there is no run to pick. Monte Carlo draws its runs as bars here, each opening one of them.',
    },
  },
  {
    part: 'Reading the fight',
    title: 'Graphs',
    text: 'Bars are the damage of each moment, coloured by crit tier. The line is the enemy’s health. Drag across a graph to look at one stretch, or click a bar for its shot and every factor behind it.',
    ring: [on('graph'), tab('graphs')],
  },
  {
    part: 'Reading the fight',
    title: 'Timeline',
    text: 'A lane for each thing over time: shots and reloads, each status on the enemy, each stack you hold.',
    ring: [on('lanes'), tab('timeline')],
  },
  {
    part: 'Reading the fight',
    title: 'Events',
    text: 'Every shot and tick, in order. Open a shot to see each hit in it, then close it.',
    ring: [on('events'), tab('events')],
    // Closed again, so that the end doesn't cover what was just opened.
    isMet: ({ openShot }) => openShot === 'gone',
  },
];
