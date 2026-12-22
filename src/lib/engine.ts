// The one place the website reaches the engine. The runtime is chosen at BUILD time by the
// Vite plugin (preview, demo or production); this file never switches it at runtime.
// `__RESTAURANT_MODE__` is a build-time constant: demo-only code below folds away in production.
import { runtime } from 'virtual:restaurant-engine/runtime';
import { MODE_CAPABILITIES } from '@profitstudio/restaurant-engine';
import type { DemoRuntime } from '@profitstudio/restaurant-engine/demo';

export const mode = __RESTAURANT_MODE__;
export { runtime };
export const client = runtime.client;
export const capabilities = MODE_CAPABILITIES[mode];
export const isSimulated = __RESTAURANT_MODE__ !== 'production';
/** The demo engine's controls (reset, storage info): null in a production build. */
export const demo: DemoRuntime | null = __RESTAURANT_MODE__ !== 'production' ? (runtime as DemoRuntime) : null;
