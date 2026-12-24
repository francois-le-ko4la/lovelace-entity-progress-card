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
      assert.equal(await isDrawn('entity-progress-card', config), false);
      assert.equal(await isDrawn('entity-progress-badge', config), isNamedByBadge);
    });
  }

  test('a config error replaces both', async () => {
    for (const tag of ['entity-progress-card', 'entity-progress-badge']) {
      assert.equal(await isDrawn(tag, { decimal: -1 }), false, tag);
      assert.equal(await isDrawn(tag, {}), true, tag);
    }
  });
});
