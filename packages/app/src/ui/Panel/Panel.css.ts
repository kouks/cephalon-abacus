import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { subhead as bandSubhead } from '../Band.css';

export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  padding: `${theme.space[4]} ${theme.space[5]}`,
  border: `1px solid ${theme.color.line.default}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
  minWidth: 0,
});

/** A band's part: no frame of its own, as the band's rules set it off (ABA-262). */
export const part = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  padding: `${theme.space[4]} ${theme.space[5]} ${theme.space[5]}`,
  minWidth: 0,
});

export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[6]}`,
});

export const heading = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const summary = style({ color: theme.color.text.secondary });

export const subhead = bandSubhead;

export const partSummary = style({ color: theme.color.text.secondary, fontSize: theme.size.md });

/** The panel's buttons, at the end of its header. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
  marginLeft: 'auto',
});
