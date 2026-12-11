import type { Library } from '@abacus/data/load/library';
import type { DamageSource, SimulationResult, Summary } from '@abacus/engine';

import { formatDamage, formatSeconds, formatShare, formatStat } from '@/format/numbers';
import type { Share } from '@/graphs/series';
import { theme } from '@/theme/Theme.css';

type Fight = Pick<SimulationResult, 'spread' | 'timeToKill' | 'lasted' | 'direct' | 'dot'>;

const TIER_COLORS = ['white', 'yellow', 'orange', 'red', 'red1', 'red2', 'red3'] as const;
const TIER_NAMES = ['White', 'Yellow', 'Orange', 'Red'];

const STATUS_COLORS: ReadonlyMap<string, string> = new Map(Object.entries(theme.color.status));

/** The runs the engine names, as the picker labels them. */
export const PICKS = [
  { id: 'fastest', label: 'Fastest' },
  { id: 'median', label: 'Median' },
  { id: 'slowest', label: 'Slowest' },
] as const;

/** Which named run a run is, if any: "Median". */
export const pickLabelOf = ({ spread }: Pick<Fight, 'spread'>, run: number) =>
  spread === undefined ? undefined : PICKS.find(({ id }) => spread.picks[id] === run)?.label;

/** "200 runs", or the one fight in expected value. */
export const titleOf = ({ spread }: Fight): string =>
  spread === undefined ? 'Expected fight' : `${formatDamage(spread.runs)} runs`;

/** How many runs killed, and how many lived through the fight's length. */
export const killedWords = ({ spread, timeToKill }: Fight, duration: number): string => {
  const length = formatSeconds(duration);
  if (spread === undefined) {
    return timeToKill === undefined
      ? `Lived through ${length}`
      : `Killed in ${formatSeconds(timeToKill)}`;
  }
  const lived = 1 - spread.killed;
  if (lived === 0) return `${formatShare(spread.killed)} killed`;
  if (spread.killed === 0) return `Every run lived through ${length}`;
  return `${formatShare(spread.killed)} killed · ${formatShare(lived)} lived through ${length}`;
};

/** DPS over the fight: its p10, median and p90 over the runs, or the one fight's. */
export const dpsOf = ({ spread, direct, dot, lasted }: Fight) =>
  spread === undefined
    ? [{ key: 'DPS', value: formatDamage((direct + dot) / lasted) }]
    : (['p10', 'median', 'p90'] as const).map((key) => ({
        key: `DPS ${key}`,
        value: formatDamage(spread.dps[key]),
      }));

const sourceWords = (what: DamageSource, library: Library) => {
  if (what.kind === 'direct') return 'Direct hits';
  if (what.kind === 'extra') return what.source.name;
  const status = library.statuses.get(what.status);
  const name = status?.name ?? what.status;
  return status?.dot?.fuse === undefined ? `${name} ticks` : name;
};

const sourceColor = (what: DamageSource) => {
  if (what.kind === 'direct') return theme.color.crit.white;
  if (what.kind === 'extra') return theme.color.accent.base;
  return STATUS_COLORS.get(what.status) ?? theme.color.text.muted;
};

/** Each source's share of the damage, DoT hatched in its status's colour. */
export const sourceSharesOf = ({ sources }: Summary, library: Library): readonly Share[] =>
  sources.map(({ share, ...what }) => ({
    id:
      what.kind === 'direct'
        ? 'direct'
        : `${what.kind}:${what.kind === 'extra' ? what.source.id : what.status}`,
    label: sourceWords(what, library),
    value: share,
    color: sourceColor(what),
    isHatched: what.kind === 'ticks',
  }));

/** White, Yellow, Orange, Red, then Red 2 and on, as the game's reds deepen. */
const tierName = (tier: number) => TIER_NAMES[tier] ?? `Red ${String(tier - 2)}`;

/** Each crit tier's share of the hits, in its own colour. */
export const critSharesOf = ({ crits }: Summary): readonly Share[] =>
  crits.map(({ tier, share }) => ({
    id: String(tier),
    label: tierName(tier),
    value: share,
    color: theme.color.crit[TIER_COLORS[Math.min(tier, TIER_COLORS.length - 1)] ?? 'white'],
  }));

/** Each status and switch, its share of the fight up, and its stacks while up. */
export const uptimeRowsOf = ({ uptime }: Summary, library: Library) =>
  uptime.map((up) => ({
    id: up.kind === 'status' ? `status:${up.status}` : `switch:${up.key}`,
    label:
      up.kind === 'status' ? (library.statuses.get(up.status)?.name ?? up.status) : up.source.name,
    width: `${String(Math.min(up.share, 1) * 100)}%`,
    share: formatShare(up.share),
    stacks: `${formatStat(up.stacks)} ${up.stacks === 1 ? 'stack' : 'stacks'}`,
  }));
