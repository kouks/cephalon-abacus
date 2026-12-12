import { composeStories } from '@storybook/react-vite';
import { render } from '@testing-library/react';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';

import { DAMAGE_ICONS, damagePartsOf } from '../damageIcons';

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

const stories = Object.entries(files).flatMap(([path, file]) =>
  Object.entries<Story>(composeStories(file))
    .filter(([, story]) => story.parameters?.damageMarks !== false)
    .map(([name, story]) => [`${path} ${name}`, story] as const),
);

/** A whole page, the landing page's, takes over 5 s to render while every test file runs at once. */
const PAGE_TIME = 30_000;

// ABA-292: every damage type and status the app names, in every story, has its mark beside it.
describe('damage marks', () => {
  it.each(stories)(
    '%s marks every damage type it names',
    (_, Story) => {
      render(<Story />);
      expect(unmarked(document.body)).toEqual([]);
    },
    PAGE_TIME,
  );
});
