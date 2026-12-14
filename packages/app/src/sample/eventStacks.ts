import type { SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import { formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { changesAt, type Context, nameOf, row } from './eventRows';
import type { Shot } from './shots';

const EPSILON = 1e-9;

type Life = SimulationResult['timeline']['stacks'][number];

/** "1, 4 and 6". */
const listed = (items: readonly string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`;

const unique = (values: readonly (number | undefined)[]) =>
  [...new Set(values.flatMap((value) => (value === undefined ? [] : [value])))].sort(
    (one, other) => one - other,
  );

/** "From shot 9, pellet 5", "From shots 1 and 2", or a stack the scenario set on the enemy. */
const fromWords = (
  lives: readonly Life[],
  shots: readonly Shot[],
  { shot, pellet }: AttackWords,
) => {
  const shotOf = (life: Life) => shots.find(({ t }) => Math.abs(t - life.t) < EPSILON)?.number;
  const numbers = unique(lives.map(shotOf)).map(String);
  if (numbers.length !== 1)
    return numbers.length === 0 ? 'Set on the enemy' : `From ${shot}s ${listed(numbers)}`;
  const pellets = unique(lives.map(({ pellet }) => pellet)).map((pellet) => String(pellet + 1));
  const which =
    pellets.length === 0
      ? ''
      : `, ${pellets.length === 1 ? pellet : `${pellet}s`} ${listed(pellets)}`;
  return `From ${shot} ${numbers[0] ?? ''}${which}`;
};

/** The stack lives that ran out in the range, those of a status at one moment together. */
const endingsIn = (fight: SimulationResult, range: Range) => {
  const groups = new Map<string, Life[]>();
  for (const life of fight.timeline.stacks) {
    if (life.until < range.from || life.until >= Math.min(range.until, fight.lasted - EPSILON))
      continue;
    const key = `${life.status}@${life.until.toFixed(6)}`;
    groups.set(key, [...(groups.get(key) ?? []), life]);
  }
  return [...groups.values()];
};

/** "Bleed stack ends", "2 Bleed stacks end", or in expected value how much of one: "Bleed stacks end". */
const endWords = (name: string, lives: readonly Life[]) => {
  const total = lives.reduce((sum, { amount }) => sum + amount, 0);
  if (lives.some(({ amount }) => amount < 1)) {
    return { label: `${name} stacks end`, amount: ` · ${formatStat(total)} of a stack` };
  }
  const label =
    lives.length === 1 ? `${name} stack ends` : `${String(lives.length)} ${name} stacks end`;
  return { label, amount: '' };
};

/** Each status's stacks that ran out in the range, with the shots and pellets they came from. */
export const statusRows = (context: Context, range: Range, shots: readonly Shot[]) =>
  endingsIn(context.fight, range).flatMap((lives) => {
    const [first] = lives;
    if (first === undefined) return [];
    const { label, amount } = endWords(nameOf(context.library, first.status), lives);
    return [
      row({
        id: `stacks-${first.status}-${String(first.until)}`,
        kind: 'statuses',
        t: first.until,
        order: 3,
        label,
        what: `${fromWords(lives, shots, context.words)}${amount}`,
        stacks: changesAt(context, first.until, first.status),
      }),
    ];
  });
