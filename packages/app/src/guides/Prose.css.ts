import { type GlobalStyleRule, globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** A guide's article on a phone: its text a size down, its tables tighter, its formulas wrapped. */
const PHONE = '(max-width: 600px)';

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/** The article's own HTML, which no class reaches: styled by its elements. */
export const prose = style({
  fontSize: theme.size.lg,
  lineHeight: 1.6,
  '@media': { [PHONE]: { fontSize: '17px' } },
});

const inProse = (selector: string, rule: GlobalStyleRule) => {
  globalStyle(`${prose} ${selector}`, rule);
};

const heading = {
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  scrollMarginTop: theme.space[6],
};

inProse('p', { margin: `${theme.space[5]} 0 0` });
inProse('h2', { ...heading, margin: '56px 0 0', fontSize: theme.size.xxl, lineHeight: 1.2 });
inProse('h3', { ...heading, margin: '36px 0 0', fontSize: '20px', lineHeight: 1.3 });
inProse('ul, ol', { margin: `${theme.space[3]} 0 0`, paddingLeft: theme.space[6] });
inProse('li + li', { marginTop: theme.space[2] });
inProse('strong', { fontWeight: theme.weight.semibold });
inProse('code', { fontFamily: MONO, fontSize: '0.9em' });

/** Plain, its cells wrapping on a phone. */
inProse('table', {
  width: '100%',
  marginTop: theme.space[6],
  borderCollapse: 'separate',
  borderSpacing: 0,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  fontSize: '16px',
  lineHeight: 1.45,
  '@media': { [PHONE]: { fontSize: theme.size.base } },
});
inProse('th, td', {
  padding: `10px ${theme.space[4]}`,
  textAlign: 'left',
  verticalAlign: 'top',
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  overflowWrap: 'break-word',
  '@media': { [PHONE]: { padding: `10px ${theme.space[2]}` } },
});
inProse('th', {
  fontSize: theme.size.base,
  fontWeight: theme.weight.medium,
  lineHeight: 1.4,
  color: theme.color.text.muted,
  borderBottomColor: theme.color.line.strong,
  background: theme.color.surface.panel,
  '@media': { [PHONE]: { fontSize: theme.size.md } },
});
inProse('tbody tr:last-child > *', { borderBottom: 0 });

/** A formula, its lines whole and scrolled sideways where wide, wrapped on a phone. */
inProse('pre', {
  margin: `${theme.space[6]} 0 0`,
  padding: `${theme.space[4]} ${theme.space[5]}`,
  border: `1px solid ${theme.color.line.default}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
  fontSize: '15px',
  lineHeight: 1.6,
  whiteSpace: 'pre',
  overflowX: 'auto',
  '@media': { [PHONE]: { whiteSpace: 'pre-wrap' } },
});
inProse('pre code', { fontSize: 'inherit' });
inProse('pre:focus-visible', {
  outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
  outlineOffset: theme.focus.offset,
});
