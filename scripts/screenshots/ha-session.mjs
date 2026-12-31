// Shared by capture.mjs and editor-check.mjs: Playwright, the Home Assistant address and token of HA_FILE, and what the
// page writes to its console. Never prints the token.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const HA_FILE = process.env.HA_FILE;
if (!HA_FILE) {
  console.error('HA_FILE must point to a file with "url:" and "token:" lines');
  process.exit(2);
}
const ha = fs.readFileSync(HA_FILE, 'utf8');
const base = ha.match(/^url:\s*(\S+)/m)?.[1];
const token = ha.match(/^token:\s*(\S+)/m)?.[1];
if (!base || !token) throw new Error(`${HA_FILE}: needs "url:" and "token:" lines`);

const PW_DIR = process.env.PW_DIR || path.join(process.env.TMPDIR || '/tmp', 'epb-playwright');
export const { chromium } = createRequire(`${PW_DIR}/`)('playwright');

export const viewUrl = (view) => new URL(view, base.endsWith('/') ? base : `${base}/`).href;

export const signIn = (page) => page.addInitScript(([o, t]) => {
  localStorage.setItem('hassTokens', JSON.stringify({
    access_token: t, token_type: 'Bearer', expires_in: 1800000000, hassUrl: o,
    clientId: `${o}/`, expires: Date.now() + 1800000000 * 1000, refresh_token: 'x',
  }));
}, [new URL(base).origin, token]);

// Expected on every page: the dev build's banner, and Chromium's performance hint on the canvas of theme-manager.ts.
const KNOWN = /DEV MODE: elements registered|Canvas2D: Multiple readback operations/;

// Errors and warnings of the page: `own` come from the card's files or carry its name, `others` are only counted.
export const watchConsole = (page) => {
  const own = new Set();
  let others = 0;
  const note = (kind, text, source) => {
    if (KNOWN.test(text)) return;
    if (/entity[- ]progress/i.test(`${text} ${source}`)) own.add(`${kind}: ${text.split('\n')[0].replaceAll(token, '***')}`);
    else others += 1;
  };
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) note(message.type(), message.text(), message.location().url);
  });
  page.on('pageerror', (error) => note('uncaught', error.message, error.stack ?? ''));
  return {
    // One line per distinct message of the card, then the verdict; returns how many.
    report: () => {
      own.forEach((line) => console.log(`CONSOLE ${line}`));
      console.log(`console: ${own.size} from the card, ${others} from elsewhere`);
      return own.size;
    },
  };
};
