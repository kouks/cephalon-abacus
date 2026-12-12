import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { stale } from '../RunSection/RunSection.css';

const RULE = `1px solid ${theme.color.line.default}`;
// Where five mod cards beside the weapon's column would squeeze their names.
const NARROW = 'screen and (max-width: 80rem)';
// Inside the band's border, so the raised ground follows its corner.
const CORNER = `calc(${theme.radius.lg} - 1px)`;

/**
 * The weapon's name over its stats, on the raised ground, beside the capacity over the mods, the
 * picker and the Incarnon evolutions across under both; on a narrow screen the weapon first, then
 * the capacity over the mods.
 */
export const section = style({
  display: 'grid',
  gridTemplateColumns: '20rem minmax(0, 1fr)',
  gridTemplateAreas: '"name capacity" "weapon mods" "picker picker" "incarnon incarnon"',
  '@media': {
    [NARROW]: {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateAreas: '"name" "weapon" "capacity" "mods" "picker" "incarnon"',
    },
  },
});

const raised = { minWidth: 0, background: theme.color.surface.raised } as const;

export const name = style({
  ...raised,
  gridArea: 'name',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  gap: `${theme.space[1]} ${theme.space[3]}`,
  padding: `${theme.space[3]} ${theme.space[5]}`,
  borderBottom: RULE,
  borderStartStartRadius: CORNER,
  '@media': { [NARROW]: { borderStartEndRadius: CORNER } },
});

export const heading = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const kind = style({ color: theme.color.text.secondary });

export const capacity = style({
  gridArea: 'capacity',
  display: 'flex',
  alignItems: 'center',
  minWidth: 0,
  padding: `${theme.space[2]} ${theme.space[5]}`,
  borderBottom: RULE,
  borderLeft: RULE,
  '@media': { [NARROW]: { borderLeft: 0, borderTop: RULE } },
});

export const weapon = style({
  ...raised,
  gridArea: 'weapon',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  padding: `${theme.space[4]} ${theme.space[5]} ${theme.space[5]}`,
});

export const mods = style({
  gridArea: 'mods',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  borderLeft: RULE,
  '@media': { [NARROW]: { borderLeft: 0 } },
});

export const grid = style({ padding: theme.space[5] });

export const picker = style({ gridArea: 'picker', minWidth: 0, borderTop: RULE });

export const incarnon = style({ gridArea: 'incarnon', minWidth: 0 });

/** The card's "Updating" tag, on the Firing mode label's line, clear of the select (ABA-317). */
export const staleCard = style([stale, { '::after': { top: 0, insetInlineEnd: 0 } }]);
