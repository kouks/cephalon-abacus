import { expect, it, vi } from 'vitest';

import { takeOver } from './takeOver';

const rootWith = (html: string) => {
  const root = document.createElement('div');
  root.innerHTML = html;
  return root;
};

it('renders at once into an empty root, with no wait for the library', () => {
  const render = vi.fn();
  void takeOver(rootWith(''), { ready: () => new Promise(() => undefined), render });
  expect(render).toHaveBeenCalledOnce();
});

it('leaves the built page up until the library is in, then presses what was pressed (ABA-653)', async () => {
  const root = rootWith('<main><button>Factor</button><button><b>Create</b></button></main>');
  const { promise, resolve } = Promise.withResolvers<undefined>();
  const pressed = vi.fn();
  const render = vi.fn(() => {
    // The live header has buttons of its own, which the built one hasn't.
    root.innerHTML = '<header><button>Rivens</button></header>';
    const main = document.createElement('main');
    for (const name of ['Factor', 'Create']) {
      const button = document.createElement('button');
      button.addEventListener('click', () => {
        pressed(name);
      });
      main.append(button);
    }
    root.append(main);
  });
  const taken = takeOver(root, { ready: () => promise, render });
  root.querySelector('b')?.click();
  expect(render).not.toHaveBeenCalled();
  resolve(undefined);
  await taken;
  expect(render).toHaveBeenCalledOnce();
  expect(pressed.mock.calls).toEqual([['Create']]);
});

it('renders without the library too, where it fails to load', async () => {
  const render = vi.fn();
  const ready = () => Promise.reject(new Error('The library is broken'));
  await takeOver(rootWith('<main></main>'), { ready, render });
  expect(render).toHaveBeenCalledOnce();
});
