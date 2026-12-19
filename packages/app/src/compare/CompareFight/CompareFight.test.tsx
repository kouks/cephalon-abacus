import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { groupFights } from '@/testing/comparedGroup';
import { fiveFights, threeExpected } from '@/testing/comparedFights';

import { CompareFight, type CompareFightProps } from './CompareFight';

const renderFight = (props: Partial<CompareFightProps> = {}) =>
  render(
    <table>
      <CompareFight builds={fiveFights} end={30} {...props} />
    </table>,
  );

describe('CompareFight', () => {
  it('names both graphs for screen readers, and keys each line to its build', () => {
    renderFight();
    const health = screen.getByRole('img', {
      name: /^The enemy’s health over each build’s median run/,
    });
    expect(health.getAttribute('aria-label')).toMatch(/D leaves it [\d,]+ health after 30 s/);
    screen.getByRole('img', { name: /^Time to kill over 20 runs\. A: median/ });
    const legend = screen.getByRole('list');
    expect(legend.textContent).toBe(
      'A · FelarxB · Felarx · CritC · Felarx · CoatD · Felarx · BudgetE · MK1-Braton',
    );
    expect(screen.getAllByText('None killed')).toHaveLength(2);
    screen.getByText('Each build’s median run');
  });

  it('drops the lines that speak of runs in expected value', () => {
    renderFight({ builds: threeExpected });
    expect(screen.queryByText('Each build’s median run')).toBeNull();
    screen.getByRole('img', { name: /^Time to kill\. A: [\d.]+ s\./ });
  });

  it('says the fights wait for Run, or that newer ones are coming', () => {
    const { rerender } = renderFight({ isOutOfDate: true, isStale: true });
    screen.getByText('Out of date');
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
    rerender(
      <table>
        <CompareFight builds={fiveFights} end={30} isStale />
      </table>,
    );
    expect(screen.queryByText('Out of date')).toBeNull();
    expect(document.querySelector('tbody[aria-busy="true"]')).not.toBeNull();
  });

  it('draws a battle group’s health, and its time to clear (ABA-577)', () => {
    renderFight({ builds: groupFights, end: 15, isGroup: true });
    screen.getByRole('heading', { name: 'Group health' });
    screen.getByRole('heading', { name: 'Time to clear' });
    screen.getByRole('img', {
      name: /^The group’s health over each build’s median run: A clears at [\d.]+ s, B leaves it [\d,]+ health after 15 s\.$/,
    });
    screen.getByRole('img', {
      name: /^Time to clear over 10 runs\. A: median .* B: none cleared\.$/,
    });
    screen.getByText('None cleared');
  });
});
