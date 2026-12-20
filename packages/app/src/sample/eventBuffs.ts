import type { Trigger } from '@abacus/data/schema/condition';

import { triggerWords } from '@/conditions/conditionals';
import { formatSeconds, formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { changeAt, type Context, type LogRow } from './eventRows';

/** What met a trigger, as something that happened: "A crit landed". */
const MET: Partial<Record<Trigger, string>> = {
  onKill: 'A kill',
  onHeadshot: 'A headshot landed',
  onWeakPointHit: 'A weak point hit landed',
  onWeakPointKill: 'A weak point kill',
  onThreeWeakPointHits: '3 pellets landed on weak points',
  onThreeOtherHits: '3 pellets landed off weak points',
  onSecondEnemyHit: 'A shot went through 2 enemies',
  onThirdEnemyHit: 'A shot went through 3 enemies',
  onCrit: 'A crit landed',
  onPlainHit: 'A hit landed that neither crit nor procced',
  onNormalMeleeHit: 'A normal melee attack landed',
  onHitTogether: 'A hit landed, or Blast went off',
  onBigCrit: 'An orange crit or higher landed',
  onReload: 'A reload ended',
  onShieldBreak: 'Shields broke',
};

const metWords = (trigger: Trigger, { library, words: attack }: Context) => {
  if (trigger === 'onHit') return `A ${attack.shot} landed`;
  if (trigger.startsWith('onStatus:')) {
    const status = trigger.slice('onStatus:'.length);
    return `A ${library.statuses.get(status)?.name ?? status} proc landed`;
  }
  const words = triggerWords(trigger);
  return MET[trigger] ?? `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
};

const stacksWords = (count: number) => (count === 1 ? 'a stack' : `${formatStat(count)} stacks`);

/** Each buff earned or refreshed in the range: what met its trigger, and how long its stacks last now. */
export const buffRows = (context: Context, { from, until }: Range): readonly LogRow[] =>
  context.fight.timeline.earned.flatMap((earned, index) => {
    const own = context.fight.timeline.switches.find(({ key }) => key === earned.key);
    if (own === undefined || earned.t < from || earned.t >= until) return [];
    const { before } = changeAt(own.steps, earned.t);
    const gained = earned.stacks - before;
    const name = own.source.name;
    const lasts = Number.isFinite(earned.until)
      ? `: ${formatSeconds(earned.until - earned.t)} more`
      : '';
    return [
      {
        id: `earned-${String(index)}`,
        kind: 'buffs',
        t: earned.t,
        order: 2,
        time: formatSeconds(earned.t),
        label: gained > 1e-6 ? `${name} earned ${stacksWords(gained)}` : `${name} refreshed`,
        what: `${metWords(own.trigger, context)}${lasts}`,
        stacks:
          gained > 1e-6 ? [`${name} ${formatStat(before)} → ${formatStat(earned.stacks)}`] : [],
        damage: '–',
      },
    ];
  });
