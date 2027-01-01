/*
 * Chrome's User-Agent stops at the major version and says Windows 10 on
 * Windows 11: the dump's browser line reads Client Hints instead.
 */

import { test, describe, type TestContext } from 'node:test';
import assert from 'node:assert/strict';

import '../../dom-setup.js';
import { browserOf, environmentReport } from '../../../src/utils/diagnostic.js';
import { CARD_CONTEXT } from '../../../src/utils/parameters.js';

const CHROME = '153.0.7300.42';
const BRANDS = [
  { brand: 'Not)A;Brand', version: '8.0.0.0' },
  { brand: 'Chromium', version: CHROME },
  { brand: 'Google Chrome', version: CHROME },
];

describe('browserOf - the exact browser and OS behind a frozen User-Agent', () => {
  test('the named brand over Chromium and the made-up one, Windows 11 from its platform version', () => {
    const hints = { fullVersionList: BRANDS, platform: 'Windows', platformVersion: '15.0.0' };
    assert.equal(browserOf(hints, true), `Google Chrome ${CHROME} — Windows 11 (15.0.0)`);
  });

  test('Chromium itself when no other brand, and the real macOS version', () => {
    const hints = { fullVersionList: BRANDS.slice(0, 2), platform: 'macOS', platformVersion: '15.3.0' };
    assert.equal(browserOf(hints, true), `Chromium ${CHROME} — macOS 15.3.0`);
  });

  test('Windows 10 below platform version 13', () => {
    const hints = { fullVersionList: BRANDS, platform: 'Windows', platformVersion: '10.0.0' };
    assert.match(browserOf(hints, true), /Windows 10 or older \(10\.0\.0\)$/);
  });

  test('Chrome < 98: brands and uaFullVersion, its old grease brand led by a space', () => {
    const hints = {
      brands: [
        { brand: ' Not;A Brand', version: '99' },
        { brand: 'Chromium', version: '92' },
      ],
      uaFullVersion: '92.0.4496.0',
      platform: 'Windows',
      platformVersion: '10.0',
    };
    assert.equal(browserOf(hints, true), 'Chromium 92.0.4496.0 — Windows 10 or 11 (10.0)');
  });

  test('no hints: the user agent line, and why over http', () => {
    assert.equal(browserOf(null, true), 'see user agent');
    assert.match(browserOf(null, false), /over http/);
  });
});

describe('environmentReport - pasted in a public issue', () => {
  const HOST = 'home.example.org:8123';
  const FILE = '/local/community/epc/entity-progress-card.js?hacstag=1';

  test('keeps the paths of the files, never the address they are served from', (t) => {
    const context = CARD_CONTEXT as { moduleUrl: string };
    const { moduleUrl } = context;
    t.after(() => {
      context.moduleUrl = moduleUrl;
    });
    context.moduleUrl = `https://${HOST}${FILE}`;

    const report = environmentReport([
      `sha-256 card   : 0123456789ab — https://${HOST}${FILE}`,
      `failed (Failed to fetch dynamically imported module: http://192.0.2.7:8123${FILE})`,
    ]);

    assert.doesNotMatch(report, /home\.example|192\.0\.2\.7|https?:/);
    assert.match(report, /editor {9}: .* — \/local\/community\/epc\//u);
    assert.ok(report.includes(`0123456789ab — ${FILE}`));
    assert.ok(report.includes(`module: ${FILE})`));
  });
});

describe('environmentReport - the card loaded twice', () => {
  const file = (directory: string, query = '') =>
    `https://home.example.org/${directory}/${CARD_CONTEXT.bundleStem}.js${query}`;
  const NO_DUPLICATE = 'duplicate load : no';
  const HACS = file('hacsfiles/epc', '?hacstag=1');

  const duplicateLine = (t: TestContext, urls: string[]): string => {
    const entries = urls.map((name) => ({ name, initiatorType: 'script' }));
    t.mock.method(performance, 'getEntriesByType', () => entries);
    return environmentReport().match(/^duplicate load : .*$/m)?.[0] ?? '';
  };

  // The second copy registers nothing: customCards never lists a type twice.
  test('two files: a duplicate, both named by their path', (t) => {
    const line = duplicateLine(t, [HACS, file('local')]);
    assert.match(line, /⚠️ YES/u);
    assert.ok(line.includes(`/hacsfiles/epc/${CARD_CONTEXT.bundleStem}.js?hacstag=1, /local/`), line);
  });

  test('one file, or the same one seen twice: none', (t) => {
    assert.equal(duplicateLine(t, [HACS]), NO_DUPLICATE);
    assert.equal(duplicateLine(t, [HACS, HACS]), NO_DUPLICATE);
  });

  test('a copy loaded beside it under its own names (?suffix=): none', (t) => {
    assert.equal(duplicateLine(t, [HACS, file('local', '?suffix=rc')]), NO_DUPLICATE);
  });
});
