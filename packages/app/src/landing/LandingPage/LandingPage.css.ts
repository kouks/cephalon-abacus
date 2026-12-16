import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { strip } from '../FeaturedBuilds/FeaturedBuilds.css';
import { container, heading, split } from '../Page.css';

export const page = style({ background: theme.color.surface.ground });

export const loading = style([container, { paddingBlock: '104px' }]);

export const hero = style([
  container,
  {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: '48px 56px',
    paddingTop: '48px',
    paddingBottom: '104px',
    // The featured builds, where there are any, take the room under it.
    selectors: { [`&:has(+ ${strip})`]: { paddingBottom: '72px' } },
  },
]);

export const intro = style({ flex: '1 1 500px', minWidth: 0, paddingTop: theme.space[6] });

export const title = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  fontSize: 'clamp(30px, 2.9vw, 42px)',
  lineHeight: 1.12,
  letterSpacing: '-0.01em',
  textWrap: 'balance',
});

/** The call to create a build, and under it what it costs: nothing. */
export const call = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: theme.space[3],
  marginTop: theme.space[8],
});

export const note = style({ fontSize: '16px', color: theme.color.text.secondary });

export const shot = style({ flex: '1.2 1 560px', minWidth: 0 });

export const does = style([container, { paddingBottom: '112px' }]);

export const doesHeading = style([heading, { marginBottom: '56px' }]);

/** The tests stand on a band of the panel's colour, the full width of the page. */
export const checked = style({ background: theme.color.surface.panel });

export const band = style([
  container,
  split,
  { alignItems: 'flex-start', gap: '40px 56px', paddingBlock: '104px' },
]);

export const points = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[5],
  margin: '36px 0 0',
});

export const point = style({ fontSize: theme.size.lg, fontWeight: theme.weight.semibold });

export const pointWords = style({
  maxWidth: '500px',
  margin: `${theme.space[1]} 0 0`,
  fontSize: '16px',
  lineHeight: 1.5,
  color: theme.color.text.secondary,
});

export const start = style([
  container,
  {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    paddingBlock: '120px',
  },
]);

export const startWords = style({
  margin: `${theme.space[4]} 0 ${theme.space[8]}`,
  fontSize: theme.size.lg,
  lineHeight: 1.5,
});
