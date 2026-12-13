import { browserStorage } from '@/sample/stored';
import { loadUserFiles } from '@/user/userFiles';

import type { Engine } from './connectEngine';
import { connectEngine } from './connectEngine';

const start = () => new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });

/** A Worker for each core the page doesn't use, at most 4, for Monte Carlo fights (ABA-323). */
const POOL = Math.min(4, Math.max(1, navigator.hardwareConcurrency - 1));

/**
 * Starts the engine in a Web Worker, and its fights' pool once one is asked for. The user's items
 * the browser kept go first, so the library a screen asks for has them (ABA-351).
 */
export const createEngine = (): Engine => {
  const engine = connectEngine(start(), () => Array.from({ length: POOL }, start));
  const kept = loadUserFiles(browserStorage());
  if (kept.length > 0) void engine.userFiles(kept);
  return engine;
};
