/*
 * What a template may return besides a text - None, an object - on the fields
 * that show it: nothing, or readable JSON, never `null` or `[object Object]`.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { CARD } from '../../../src/utils/parameters.js';
import '../../../src/index.js';

type CardEl = HTMLElement & {
  setConfig?: (c: unknown) => void;
  hass?: unknown;
  _renderNameInfo?: (content: unknown) => void;
  _renderName?: (content: unknown) => void;
  _cardView?: { jinjaState: { setResolvedHide: (content: unknown) => void; resolvedHide: Set<string> } };
};

const mount = async () => {
  const el = document.createElement('entity-progress-card') as CardEl;
  el.setConfig?.({ type: 'custom:entity-progress-card', entity: TEST_ENTITY, name_info: 'Left' });
  document.body.appendChild(el);
  el.hass = makeHass();
  await flushFrames();
  return el;
};

describe('a template that returns no text', () => {
  test('name_info', async () => {
    const el = await mount();
    const shown = () => el.shadowRoot?.querySelector(`.${CARD.htmlStructure.elements.nameExtra.class}`)?.textContent;
    for (const [content, expected] of [
      ['Right', 'Right'],
      [null, ''],
      [{ code: 1 }, '{"code":1}'],
    ]) {
      el._renderNameInfo?.(content);
      await flushFrames();
      assert.equal(shown(), expected);
    }
  });

  test("a Template card's name", async () => {
    const tag = 'entity-progress-card-template';
    const el = document.createElement(tag) as CardEl;
    el.setConfig?.({ type: `custom:${tag}`, entity: TEST_ENTITY, name: '{{ x }}' });
    document.body.appendChild(el);
    el.hass = makeHass();
    await flushFrames();
    const shown = () => el.shadowRoot?.querySelector(`.${CARD.htmlStructure.elements.nameMain.class}`)?.textContent;
    for (const [content, expected] of [
      [' Kitchen ', 'Kitchen'],
      [null, ''],
      [{ code: 1 }, '{"code":1}'],
    ]) {
      el._renderName?.(content);
      await flushFrames();
      assert.equal(shown(), expected);
    }
  });

  test('hide', async () => {
    const el = await mount();
    const jinjaState = el._cardView?.jinjaState;
    jinjaState?.setResolvedHide(null);
    assert.deepEqual([...(jinjaState?.resolvedHide ?? ['no state'])], []);
  });
});
