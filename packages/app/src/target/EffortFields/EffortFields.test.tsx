import type { Scenario } from '@abacus/data/schema/scenario';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { EffortFields } from './EffortFields';

const renderFields = (scenario: Scenario) => {
  const handleChange = vi.fn<(next: Scenario) => void>();
  render(<EffortFields scenario={scenario} library={library} onChange={handleChange} />);
  return () => handleChange.mock.lastCall?.[0];
};

const field = (name: string | RegExp) => screen.getByRole<HTMLInputElement>('textbox', { name });

it('writes headshots, the body taking the rest, and misses, by keyboard', async () => {
  const last = renderFields(lancerFight);
  await userEvent.clear(field('Headshots'));
  await userEvent.type(field('Headshots'), '25{Enter}');
  expect(last()?.aim).toEqual({ head: 0.25, body: 0.75, missBy: 0 });

  await userEvent.clear(field(/^Misses by/));
  await userEvent.type(field(/^Misses by/), '2{Enter}');
  expect(last()?.aim).toEqual({ head: 0.6, body: 0.4, missBy: 2 });
});

const at = (id: string) => ({ ...lancerFight, enemy: { ...lancerFight.enemy, id } });

it('has no part to pick where headshots can only hit a head, or what counts as one', () => {
  renderFields(lancerFight);
  renderFields(at('charger'));
  expect(screen.queryByRole('button', { name: /Headshots hit/ })).toBeNull();
});

it('aims the head share at another part by keyboard', async () => {
  const last = renderFields(at('ancient-disruptor'));
  const part = screen.getByRole('button', { name: /Headshots hit/ });
  expect(part.textContent).toContain('Head');
  part.focus();
  await userEvent.keyboard('{Enter}{ArrowUp}{Enter}');
  expect(last()?.aim.weakPoint).toBe('upper-back');
});
