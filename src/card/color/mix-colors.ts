// The only place that writes a color-mix() from JS (enforced by ESLint): no
// @supports there, and one an engine doesn't know voids the whole background.

import { HAS_COLOR_MIX } from '../../utils/browser-support.js';

// `percent` of `to` over `from`; `from` alone where color-mix() is missing.
const mixColors = (from: string, to: string, percent: number): string =>
  HAS_COLOR_MIX ? `color-mix(in srgb, ${to} ${percent}%, ${from})` : from;

export { mixColors };
