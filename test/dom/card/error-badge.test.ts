/*
 * A config error takes Home Assistant's element for the place it is in:
 * hui-error-badge on a badge, hui-error-card on a card, ha-alert until loaded.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { assertUndefined } from '../../helpers.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import '../../../src/index.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };
type ErrorEl = Element & { config?: Record<string, unknown> };

const BADGE = 'entity-progress-badge';
const CARD = 'entity-progress-card';
const ERROR_BADGE = 'hui-error-badge';
const ERROR_CARD = 'hui-error-card';
const ENTITY_BADGE = 'ha-badge';
const MISSING = 'sensor.nope';

const mount = async (tag: string, option: Record<string, unknown> = { decimal: -1 }) => {
  const el = document.createElement(tag) as CardEl;
  const config = { type: `custom:${tag}`, entity: TEST_ENTITY, tap_action: { action: 'more-info' }, ...option };
  el.setConfig?.(config);
  document.body.appendChild(el);
  el.hass = makeHass();
  await flushFrames();
  return { el, config, shown: el.shadowRoot?.firstElementChild as ErrorEl };
};

const countActions = (el: HTMLElement) => {
  let count = 0;
  el.addEventListener('hass-action', () => {
    count += 1;
  });
  el.dispatchEvent(new CustomEvent('action', { detail: { action: 'tap' } }));
  return count;
};

const defineStub = (tag: string) =>
  customElements.define(
    tag,
    class extends HTMLElement {
      config?: unknown;
      preview = false;

      setConfig(config: unknown) {
        this.config = config;
      }

      // As hui-error-card: one row, or as many as its detail in edit mode.
      getGridOptions() {
        return { rows: this.preview ? 'auto' : 1 };
      }
    },
  );

describe('a config error', () => {
  test('ha-alert while Home Assistant has not loaded its element', async () => {
    assert.equal((await mount(BADGE)).shown.localName, 'ha-alert');
  });

  test('the badge shows hui-error-badge, the card hui-error-card', async () => {
    defineStub(ERROR_BADGE);
    defineStub(ERROR_CARD);
    const badge = await mount(BADGE);
    assert.equal(badge.shown.localName, ERROR_BADGE);
    assert.match(String(badge.shown.config?.error), /^decimal/);
    assert.deepEqual(badge.shown.config?.origConfig, badge.config);
    const missing = await mount(BADGE, { watermark: { high: { entity: MISSING } } });
    assert.equal(missing.shown.localName, ERROR_BADGE);
    assert.match(String(missing.shown.config?.error), /^watermark\.high\.entity/);
    assert.equal((await mount(CARD)).shown.localName, ERROR_CARD);
  });

  test('the card gives its edit mode size as soon as Home Assistant turns it on', async () => {
    const { el } = await mount(CARD);
    const sized = el as CardEl & { preview?: boolean; getGridOptions: () => { rows: unknown } };
    assert.equal(sized.getGridOptions().rows, 1);
    sized.preview = true;
    assert.equal(sized.getGridOptions().rows, 'auto');
  });

  test('a missing or malformed entity: named on ha-badge, hui-warning on the card', async () => {
    defineStub(ENTITY_BADGE);
    defineStub('hui-warning');
    for (const entity of [MISSING, 'not_an_entity_id']) {
      const { shown, el } = await mount(BADGE, { entity });
      assert.equal(shown.localName, ENTITY_BADGE, entity);
      assert.equal((shown as Element & { label?: string }).label, entity);
      assert.equal(countActions(el), 0);
      assert.equal((await mount(CARD, { entity })).shown.localName, 'hui-warning', entity);
    }
  });

  test('orange and unnamed while HA loads, red and named once it runs', async () => {
    const { shown, el } = await mount(BADGE, { entity: MISSING });
    const badge = () => el.shadowRoot?.firstElementChild as HTMLElement & { label?: string };
    const color = () => badge().style.getPropertyValue('--badge-color');
    assert.match(color(), /red/, shown.localName);
    assert.equal(badge().label, MISSING);
    el.hass = makeHass({ config: { version: '2026.9.0', state: 'NOT_RUNNING' } });
    await flushFrames();
    assert.match(color(), /orange/);
    assertUndefined(badge().label);
  });

  test('no entity at all: ha-badge without a label, a config error on the card', async () => {
    for (const entity of [undefined, null, '']) {
      const { shown } = await mount(BADGE, { entity });
      assert.equal(shown.localName, ENTITY_BADGE, String(entity));
      assertUndefined((shown as Element & { label?: string }).label);
      assert.equal((await mount(CARD, { entity })).shown.localName, ERROR_CARD, String(entity));
    }
  });

  test('a tap on the error badge leaves it to its own dialog', async () => {
    assert.equal(countActions((await mount(BADGE)).el), 0);
    assert.equal(countActions((await mount(BADGE, {})).el), 1);
  });
});
