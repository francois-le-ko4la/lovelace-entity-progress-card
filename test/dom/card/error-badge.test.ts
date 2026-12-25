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
const ERROR_BADGE = 'hui-error-badge';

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
    defineStub('hui-error-card');
    const badge = await mount(BADGE);
    assert.equal(badge.shown.localName, ERROR_BADGE);
    assert.match(String(badge.shown.config?.error), /^decimal/);
    assert.deepEqual(badge.shown.config?.origConfig, badge.config);
    const missing = await mount(BADGE, { watermark: { high: { entity: 'sensor.nope' } } });
    assert.equal(missing.shown.localName, ERROR_BADGE);
    assert.match(String(missing.shown.config?.error), /^watermark\.high\.entity/);
    assert.equal((await mount('entity-progress-card')).shown.localName, 'hui-error-card');
  });

  test('the card gives its edit mode size as soon as Home Assistant turns it on', async () => {
    const { el } = await mount('entity-progress-card');
    const sized = el as CardEl & { preview?: boolean; getGridOptions: () => { rows: unknown } };
    assert.equal(sized.getGridOptions().rows, 1);
    sized.preview = true;
    assert.equal(sized.getGridOptions().rows, 'auto');
  });

  test('a missing or malformed entity: named on ha-badge, hui-warning on the card', async () => {
    defineStub('ha-badge');
    defineStub('hui-warning');
    for (const entity of ['sensor.nope', 'not_an_entity_id']) {
      const { shown, el } = await mount(BADGE, { entity });
      assert.equal(shown.localName, 'ha-badge', entity);
      assert.equal((shown as Element & { label?: string }).label, entity);
      assert.equal(countActions(el), 0);
      assert.equal((await mount('entity-progress-card', { entity })).shown.localName, 'hui-warning', entity);
    }
  });

  test('no entity at all: ha-badge without a label, a config error on the card', async () => {
    for (const entity of [undefined, null, '']) {
      const { shown } = await mount(BADGE, { entity });
      assert.equal(shown.localName, 'ha-badge', String(entity));
      assertUndefined((shown as Element & { label?: string }).label);
      assert.equal((await mount('entity-progress-card', { entity })).shown.localName, 'hui-error-card', String(entity));
    }
  });

  test('a tap on the error badge leaves it to its own dialog', async () => {
    assert.equal(countActions((await mount(BADGE)).el), 0);
    assert.equal(countActions((await mount(BADGE, {})).el), 1);
  });
});
