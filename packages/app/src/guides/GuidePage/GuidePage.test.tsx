import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUIDES, loadArticle } from '../guides';
import { GuidePage } from './GuidePage';

describe('GuidePage (ABA-651)', () => {
  it('opens on its article at once where it was made ahead, its build’s card after its sentence', async () => {
    const guide = must(GUIDES[0], 'No guide');
    await loadArticle(guide.slug);
    render(<GuidePage guide={guide} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(guide.heading);
    const back = within(screen.getByRole('article')).getByRole('link', { name: 'Guides' });
    expect(back.getAttribute('href')).toBe('/guides');
    const card = screen.getByRole('link', { name: /^Corecracker/ });
    expect(card.getAttribute('href')).toMatch(/^\/share#/);
    expect(card.previousElementSibling?.lastElementChild?.textContent).toMatch(
      /open the Corecracker build from the front page/,
    );
    const sections = screen.getByRole('navigation', { name: 'Sections' });
    expect(within(sections).getByRole('link', { name: 'A whole hit' }).getAttribute('href')).toBe(
      '#a-whole-hit',
    );
    const more = screen.getByRole('region', { name: 'More guides' });
    expect(within(more).getAllByRole('link')).toHaveLength(GUIDES.length - 1);
  });

  it('loads its article where it wasn’t', async () => {
    render(<GuidePage guide={must(GUIDES[4], 'No DPS guide')} />);
    expect(screen.queryByRole('navigation', { name: 'Sections' })).toBeNull();
    expect(await screen.findByRole('heading', { name: "Averages can't kill" })).toBeDefined();
    expect(screen.getByRole('link', { name: /^Praedos.*Time to clear/ })).toBeDefined();
  });
});
