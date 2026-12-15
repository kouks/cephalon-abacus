import { composeStories } from '@storybook/react-vite';
import { render } from '@testing-library/react';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';

import * as short from '@/graphs/ShortNumber/ShortNumber.css';

import { DAMAGE_ICONS, damagePartsOf } from '../damageIcons';
import { DamageText } from './DamageText';

type StoryFile = Parameters<typeof composeStories>[0];

type Story = ComponentType & {
  /** `false` where its damage words are the player's own, as a build's label: left as typed. */
  readonly parameters?: { readonly damageMarks?: false };
};

const files = import.meta.glob<StoryFile>('/src/**/*.stories.tsx', { eager: true });

/** A text that names a damage type starts with that name, after its mark. */
const isMarked = (node: Node, named: readonly string[]) =>
  named.length === 1 &&
  node.textContent?.trimStart().startsWith(named[0] ?? '') === true &&
  node.previousSibling?.nodeName === 'IMG';

/** The text on the page that names a damage type without its mark; a native option can't have one. */
const unmarked = (root: Node) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: string[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const named = damagePartsOf(node.textContent ?? '')
      .filter(({ type }) => type !== undefined && DAMAGE_ICONS[type] !== undefined)
      .map(({ text }) => text);
    const isOption = node.parentElement?.nodeName === 'OPTION';
    if (named.length > 0 && !isOption && !isMarked(node, named)) found.push(node.textContent ?? '');
  }
  return found;
};

const MARKS: ReadonlySet<string | undefined> = new Set(Object.values(DAMAGE_ICONS));

const isMark = (node: Node) =>
  node instanceof HTMLImageElement && MARKS.has(node.getAttribute('src') ?? undefined);

/** Marks two in a row with no word between: a name marked twice, as its own and by DamageText. */
const doubled = (root: Node) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let found = 0;
  let wasMark = false;
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (isMark(node)) found += wasMark ? 1 : 0;
    if (isMark(node)) wasMark = true;
    else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) wasMark = false;
  }
  return found;
};

const stories = Object.entries(files).flatMap(([path, file]) =>
  Object.entries<Story>(composeStories(file))
    .filter(([, story]) => story.parameters?.damageMarks !== false)
    .map(([name, story]) => [`${path} ${name}`, story] as const),
);

/** A whole page, the landing page's, takes over 5 s to render while every test file runs at once. */
const PAGE_TIME = 30_000;

// ABA-292: every damage type and status the app names, in every story, has its mark beside it,
// once (ABA-394).
describe('damage marks', () => {
  it.each(stories)(
    '%s marks every damage type it names, once',
    (_, Story) => {
      render(<Story />);
      expect(unmarked(document.body)).toEqual([]);
      expect(doubled(document.body)).toBe(0);
    },
    PAGE_TIME,
  );
});

it('finds a name marked twice (ABA-394)', () => {
  const mark = DAMAGE_ICONS['impact'] ?? '';
  render(
    <p>
      <img src={mark} alt="" /> <img src={mark} alt="" />
      Impact, <img src={mark} alt="" />
      Impact
    </p>,
  );
  expect(doubled(document.body)).toBe(1);
});

it('mutes the unit of a short number, as ShortNumber does (ABA-454)', () => {
  const { container } = render(<DamageText>12.35M damage · inflicts Heat</DamageText>);
  expect(container.querySelector(`.${short.magnitude}`)?.textContent).toBe('M');
  expect(container.textContent).toBe('12.35M damage · inflicts Heat');
});
