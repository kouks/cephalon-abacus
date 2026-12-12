import type { Engine } from './connectEngine';
import { connectEngine } from './connectEngine';

const start = () => new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });

/** A Worker for each core the page doesn't use, at most 4, for Monte Carlo fights (ABA-323). */
const POOL = Math.min(4, Math.max(1, navigator.hardwareConcurrency - 1));

/** Starts the engine in a Web Worker, and its fights' pool once one is asked for. */
export const createEngine = (): Engine =>
  connectEngine(start(), () => Array.from({ length: POOL }, start));
