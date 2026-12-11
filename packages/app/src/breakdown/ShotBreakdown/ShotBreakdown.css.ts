import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';

const NARROW = 'screen and (max-width: 60rem)';

/** The pellets, their factors and the warnings, and the shot in all down the right, or under them where narrow. */
export const breakdown = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 360px',
  gridTemplateRows: 'auto 1fr auto',
  minHeight: '100%',
  '@media': { [NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'none' } },
});

/** Cards flush in the row, which scrolls sideways where there are many. */
export const pellets = style({
  display: 'flex',
  minHeight: '56px',
  borderBottom: `1px solid ${theme.color.line.default}`,
  overflowX: 'auto',
});

export const pelletsLabel = style([
  subhead,
  {
    flex: 'none',
    alignSelf: 'center',
    padding: `0 ${theme.space[4]} 0 ${theme.space[5]}`,
    fontFamily: theme.font.display,
  },
]);

export const chain = style({ padding: `${theme.space[3]} ${theme.space[5]} ${theme.space[4]}` });

export const aside = style({
  gridColumn: 2,
  gridRow: '1 / -1',
  borderLeft: `1px solid ${theme.color.line.default}`,
  background: theme.color.surface.raised,
  '@media': {
    [NARROW]: {
      gridColumn: 'auto',
      gridRow: 'auto',
      borderLeft: 0,
      borderTop: `1px solid ${theme.color.line.default}`,
    },
  },
});

export const warnings = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  margin: 0,
  padding: `10px ${theme.space[5]}`,
  borderTop: `1px solid ${theme.color.line.default}`,
  listStyle: 'none',
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
});

globalStyle(`${warnings} li`, { display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const warningIcon = style({ display: 'flex', color: theme.color.feedback.warning });
