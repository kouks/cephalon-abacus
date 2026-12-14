import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';

const PHONE = 'screen and (max-width: 40rem)';

/** A group's name, as a band part's title. */
export const heading = subhead;

/** The rail of groups, then the buffs, a rule between them; the rail over them on a phone. */
export const picker = style({
  display: 'grid',
  gridTemplateColumns: '13.5rem minmax(0, 1fr)',
  minHeight: '100%',
  '@media': { [PHONE]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const rail = style({
  padding: `${theme.space[4]} ${theme.space[3]}`,
  borderRight: `1px solid ${theme.color.line.default}`,
  '@media': {
    [PHONE]: { borderRight: 0, borderBottom: `1px solid ${theme.color.line.default}` },
  },
});

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[4],
  minWidth: 0,
  padding: `${theme.space[4]} ${theme.space[5]}`,
});

export const section = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

/** A choice of one: its members together, a rule down their side. */
export const choice = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  marginInlineStart: '9px',
  paddingInlineStart: '9px',
  borderInlineStart: `2px solid ${theme.color.line.control}`,
});
