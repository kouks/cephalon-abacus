import { UNSTABLE_ToastQueue as ToastQueue } from 'react-aria-components';

/** A short message: what happened, and what to do about it if anything. */
export type ToastContent = {
  readonly title: string;
  readonly description?: string;
  readonly tone?: 'neutral' | 'success' | 'error';
};

// shortcut: React Aria's toasts are UNSTABLE_ in 1.22; drop the prefixes once they are stable.
/** The app's one queue of toasts, which `Toasts` shows. */
export const toasts = new ToastQueue<ToastContent>({ maxVisibleToasts: 4 });

/**
 * Shows a toast. An error stays until it is dismissed, since it may need acting on; the rest go
 * after 6 s, a timer React Aria pauses while the toasts are hovered or focused.
 */
export const showToast = (content: ToastContent): string =>
  toasts.add(content, content.tone === 'error' ? {} : { timeout: 6000 });
