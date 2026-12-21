import { flushSync } from 'react-dom';

const buttonsIn = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('main button')];

export type TakeOver = {
  /** What the live page opens on: the library. */
  readonly ready: () => Promise<unknown>;
  readonly render: () => void;
};

/**
 * Renders the app into `root`. Where the build put the landing page's HTML there (ABA-653), that
 * stays on screen until the live page can open as it is, and a button pressed meanwhile is pressed
 * again on the live one.
 */
export const takeOver = async (root: HTMLElement, { ready, render }: TakeOver) => {
  if (!root.hasChildNodes()) {
    render();
    return;
  }
  let pressed = -1;
  const handleClick = ({ target }: Event) => {
    pressed = buttonsIn(root).findIndex((button) => button.contains(target as Node));
  };
  root.addEventListener('click', handleClick);
  // Without the library the live page says it is loading, as it did before.
  await ready().catch(() => undefined);
  root.removeEventListener('click', handleClick);
  flushSync(render);
  buttonsIn(root)[pressed]?.click();
};
