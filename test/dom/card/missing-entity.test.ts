/*
 * Which missing entity replaces the element: any of them on a card; on a badge
 * all but a min/max one, which it names itself.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import '../../../src/index.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };

const MISSING = { entity: 'sensor.does_not_exist' };

const CARD = 'entity-progress-card';
const BADGE = 'entity-progress-badge';

const OPTIONS: Record<string, Record<string, unknown>> = {
  entity: MISSING,
  max_value: { max_value: MISSING },
  watermark: { watermark: { high: MISSING } },
  alert_when: { alert_when: { above: MISSING } },
  bar_stack: { bar_stack: { entities: [MISSING] } },
};

const isDrawn = async (tag: string, option: Record<string, unknown>) => {
  const el = document.createElement(tag) as CardEl;
  el.setConfig?.({ type: `custom:${tag}`, entity: TEST_ENTITY, ...option });
  document.body.appendChild(el);
  el.hass = makeHass();
  await flushFrames();
  return el.shadowRoot?.querySelector('.bar-container') !== null;
};

describe('a missing entity', () => {
  for (const [option, config] of Object.entries(OPTIONS)) {
    const isNamedByBadge = option === 'max_value';
    test(`${option}: replaces the card, ${isNamedByBadge ? 'not' : 'and'} the badge`, async () => {
      assert.equal(await isDrawn(CARD, config), false);
      assert.equal(await isDrawn(BADGE, config), isNamedByBadge);
    });
  }

  // As Tile: HA has not loaded its entities yet, none is missing for good.
  for (const [option, config] of Object.entries(OPTIONS)) {
    test(`${option}: reads as HA starting until HA runs`, async () => {
      const tag = CARD;
      const el = document.createElement(tag) as CardEl;
      el.setConfig?.({ type: `custom:${tag}`, entity: TEST_ENTITY, ...config });
      document.body.appendChild(el);
      const textWhile = async (state: string) => {
        el.hass = makeHass({ config: { version: '2026.9.0', state } });
        await flushFrames();
        return el.shadowRoot?.textContent ?? '';
      };
      assert.match(await textWhile('NOT_RUNNING'), /warning\.starting/);
      assert.doesNotMatch(await textWhile('RUNNING'), /warning\.starting/);
      assert.match(await textWhile('NOT_RUNNING'), /warning\.starting/);
    });
  }

  test('a badge reads as HA starting too, its own entity included', async () => {
    const tag = BADGE;
    for (const option of ['entity', 'max_value', 'bar_stack']) {
      const el = document.createElement(tag) as CardEl;
      el.setConfig?.({ type: `custom:${tag}`, entity: TEST_ENTITY, ...OPTIONS[option] });
      document.body.appendChild(el);
      el.hass = makeHass({ config: { version: '2026.9.0', state: 'NOT_RUNNING' } });
      await flushFrames();
      assert.match(el.shadowRoot?.textContent ?? '', /startup_progress\.starting/, option);
    }
  });

  test('a badge takes the long text on a HA without the short one', async () => {
    const el = document.createElement(BADGE) as CardEl;
    el.setConfig?.({ type: 'custom:entity-progress-badge', ...MISSING });
    document.body.appendChild(el);
    const localize = (key: string) => (key.startsWith('ui.startup_progress') ? '' : key);
    el.hass = makeHass({ config: { version: '2026.9.0', state: 'NOT_RUNNING' }, localize });
    await flushFrames();
    assert.match(el.shadowRoot?.textContent ?? '', /warning\.starting/);
  });

  test('a config error replaces both', async () => {
    for (const tag of [CARD, BADGE]) {
      assert.equal(await isDrawn(tag, { decimal: -1 }), false, tag);
      assert.equal(await isDrawn(tag, {}), true, tag);
    }
  });
});
