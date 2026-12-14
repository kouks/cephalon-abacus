import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/**
 * Its title, then a button for each tab, a rule between them; the buttons a row under the title
 * where they would squeeze their lines, two a row on a narrow screen, and one on a phone.
 */
const bandOf = (tabs: number) => {
  const lines = `repeat(${String(tabs)}, minmax(0, 1fr))`;
  return style({
    display: 'grid',
    gridTemplateColumns: `15rem ${lines}`,
    '@media': {
      'screen and (max-width: 75rem)': { gridTemplateColumns: lines },
      'screen and (max-width: 56rem)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
      'screen and (max-width: 40rem)': { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
  });
};

/** A column for each of a gun's four tabs. */
export const band = bandOf(4);

/** A column for each of a melee weapon's three: it has no Combat and effort. */
export const meleeBand = bandOf(3);

export const title = style({
  display: 'flex',
  alignItems: 'center',
  minWidth: 0,
  padding: `${theme.space[3]} ${theme.space[5]}`,
  background: theme.color.surface.raised,
  '@media': { 'screen and (max-width: 75rem)': { gridColumn: '1 / -1' } },
});

export const open = style([
  focusRing,
  {
    display: 'flex',
    alignItems: 'center',
    gap: theme.space[3],
    minWidth: 0,
    padding: `${theme.space[3]} ${theme.space[5]}`,
    border: 0,
    background: 'transparent',
    color: 'inherit',
    font: 'inherit',
    textAlign: 'start',
    cursor: 'pointer',
    selectors: { '&[data-hovered]': { background: theme.color.surface.raised } },
  },
]);

export const text = style({
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  flex: 1,
  minWidth: 0,
});

/** One line, cut short with an ellipsis where it runs out of room: the dialog has the rest. */
export const summary = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  color: theme.color.text.primary,
});

export const chevron = style({ display: 'flex', flex: 'none', color: theme.color.text.secondary });
