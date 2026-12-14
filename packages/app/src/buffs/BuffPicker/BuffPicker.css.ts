import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';

const PHONE = 'screen and (max-width: 40rem)';

/** A group's name, as a band part's title. */
export const heading = subhead;

/**
 * The rail of groups, then the buffs, a rule between them, as tall as its parent lets it be: the
 * rail and the search stay put, and the buffs scroll under the search (ABA-402). On a phone the rail
 * is over them, and the page around it scrolls.
 */
export const picker = style({
  display: 'grid',
  gridTemplateColumns: '13.5rem minmax(0, 1fr)',
  gridTemplateRows: 'minmax(0, 1fr)',
  height: '100%',
  '@media': {
    [PHONE]: { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'none', height: 'auto' },
  },
});

/** A scroll box is positioned, so the hidden inputs of its controls scroll with them. */
const scroll = { position: 'relative', overflowY: 'auto' } as const;

export const rail = style({
  ...scroll,
  padding: `${theme.space[4]} ${theme.space[3]}`,
  borderRight: `1px solid ${theme.color.line.default}`,
  '@media': {
    [PHONE]: {
      overflowY: 'visible',
      borderRight: 0,
      borderBottom: `1px solid ${theme.color.line.default}`,
    },
  },
});

export const list = style({ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 });

/** Room under the search, so the buffs scroll out of sight clear of it. */
export const search = style({ padding: `${theme.space[4]} ${theme.space[5]} ${theme.space[3]}` });

export const buffs = style({
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[4],
  ...scroll,
  padding: `${theme.space[1]} ${theme.space[5]} ${theme.space[4]}`,
  '@media': { [PHONE]: { overflowY: 'visible' } },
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
