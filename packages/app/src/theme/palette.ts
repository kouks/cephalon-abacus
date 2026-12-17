import { rarities } from './rarities';
import { shards } from './shards';

/**
 * The dark theme's colours: the reference design's "spin 1 - sharper" (ABA-175). A light theme is
 * another object of this shape, filled in by `theme.css.ts` under its own selector.
 */
export const dark = {
  surface: {
    ground: '#0E1013',
    panel: '#14171B',
    raised: '#1A1E24',
    hover: '#1C2026',
    selected: '#20262E',
    /** Under what deletes, while it is focused or hovered: a menu's Delete, the archive's bin. */
    danger: '#33211F',
  },
  line: {
    subtle: '#1E232A',
    default: '#22262D',
    strong: '#2E333B',
    /** Borders of controls, which need 3:1 against what they sit on. */
    control: '#6B7380',
  },
  text: {
    primary: '#E7E9EC',
    secondary: '#C4C9D0',
    muted: '#9AA1AB',
    inverse: '#0E1013',
  },
  accent: {
    base: '#5CC8E8',
    text: '#7FD3EE',
    hover: '#B5E7F7',
    wash: '#10262E',
    onWash: '#BDEBF8',
    on: '#06141A',
  },
  feedback: {
    danger: '#F0857F',
    warning: '#E3C35F',
    success: '#7BD3A0',
  },
  /** What sits under popovers and dialogs. */
  overlay: {
    shadow: 'rgb(0 0 0 / 0.4)',
    scrim: 'rgb(0 0 0 / 0.6)',
    /** The light a mod card catches where it leans toward the pointer. */
    glare: 'rgb(255 255 255 / 0.22)',
  },
  /** Crit tiers, white to the deepest red the game shows, as hits and bars are coloured. */
  crit: {
    white: '#8A929C',
    yellow: '#E3C35F',
    orange: '#E8873A',
    red: '#EE5A4F',
    red1: '#DA4274',
    red2: '#B9409A',
    red3: '#8A44B4',
  },
  /**
   * Each compared build's, in the order builds take them (ABA-404): marks only, never text. Checked
   * for telling neighbours apart with colour-blind vision.
   */
  build: {
    blue: '#338CED',
    orange: '#E76624',
    teal: '#00A888',
    amber: '#D28E05',
    pink: '#E24D8B',
    green: '#0AAC23',
  },
  /** Each status by its id in `statuses.json`. */
  status: {
    knockback: '#8FA6C4',
    weakened: '#C9B77A',
    bleed: '#D08A6A',
    ignite: '#F08A4B',
    freeze: '#7FC4F0',
    'tesla-chain': '#B49CF5',
    poison: '#7CCB5E',
    detonate: '#E9A93E',
    corrosion: '#C3CF4E',
    'gas-cloud': '#5EC9A6',
    disrupt: '#6E9CF5',
    confusion: '#E8D65A',
    virus: '#C77DB5',
    'bullet-attractor': '#E7D7A4',
    'status-vulnerability': '#E6A7C8',
    microwave: '#F2A07C',
    lifted: '#A9B4C2',
    knockdown: '#A0A8B3',
    ragdoll: '#B7BEC8',
    stun: '#AEB0BD',
  },
};

export type Palette = typeof dark & {
  readonly rarity: typeof rarities;
  readonly shard: typeof shards;
};

export const DARK: Palette = { ...dark, rarity: rarities, shard: shards };
