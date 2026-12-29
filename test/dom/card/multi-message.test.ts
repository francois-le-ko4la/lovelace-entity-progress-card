/*
 * A Multi says once, in place of its rows, that Home Assistant loads or that
 * one of them cannot be drawn.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import '../../../src/index.js';

type MultiEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };

const LATE = 'sensor.late';
const MULTI_CARD = 'entity-progress-multi-card';

const mount = (tag: string, entities: unknown[]) => {
  const base = makeHass();
  const states = base.states as Record<string, object>;
  const loaded = { ...states, [LATE]: { ...states[TEST_ENTITY], entity_id: LATE } };
  const el = document.createElement(tag) as MultiEl;
  el.setConfig?.({ type: `custom:${tag}`, entities });
  document.body.appendChild(el);
  return async (state: string, isLoaded: boolean) => {
    el.hass = { ...base, states: isLoaded ? loaded : states, config: { version: '2026.9.0', state } };
    await flushFrames();
    const root = el.shadowRoot as ShadowRoot;
    const rows = [...root.querySelectorAll('.multi-item > *')];
    return {
      hasMessage: el.hasAttribute('has-message'),
      notice: root.querySelector('.multi-notice')?.textContent ?? '',
      drawn: rows.map((row) => row.shadowRoot?.querySelector('.bar-container') !== null),
    };
  };
};

const DRAWN = { hasMessage: false, notice: '', drawn: [true, true] };

describe('a Multi while Home Assistant starts', () => {
  for (const tag of [MULTI_CARD, 'entity-progress-multi-feature']) {
    for (const [name, row] of [
      ["a row's own entity", { entity: LATE }],
      ["a row's option", { entity: TEST_ENTITY, max_value: { entity: LATE } }],
    ] as const) {
      test(`${tag}: one message for ${name}, then its rows again`, async () => {
        const during = mount(tag, [row, TEST_ENTITY]);
        assert.deepEqual(await during('RUNNING', true), DRAWN);
        const starting = await during('NOT_RUNNING', false);
        assert.equal(starting.hasMessage, true);
        assert.match(starting.notice, /^ui\.panel\.lovelace\.warning\.starting$/);
        assert.deepEqual(await during('NOT_RUNNING', true), DRAWN);
        await during('NOT_RUNNING', false);
        assert.deepEqual(await during('RUNNING', true), DRAWN);
      });
    }

    test(`${tag}: no starting message without a waiting row, nor once HA runs`, async () => {
      assert.deepEqual(await mount(tag, [TEST_ENTITY, TEST_ENTITY])('NOT_RUNNING', false), DRAWN);
      const during = mount(tag, [LATE, TEST_ENTITY]);
      assert.equal((await during('NOT_RUNNING', false)).hasMessage, true);
      assert.match((await during('RUNNING', false)).notice, /^sensor\.late · /);
    });
  }

  test('mounted while HA starts', async () => {
    const { hasMessage } = await mount(MULTI_CARD, [LATE])('NOT_RUNNING', false);
    assert.equal(hasMessage, true);
  });
});

describe('a Multi with a row that cannot be drawn', () => {
  for (const tag of [MULTI_CARD, 'entity-progress-multi-feature']) {
    test(`${tag}: a missing entity is named, then the rows come back`, async () => {
      const during = mount(tag, [TEST_ENTITY, LATE]);
      const missing = await during('RUNNING', false);
      assert.equal(missing.hasMessage, true);
      assert.match(missing.notice, /^sensor\.late · /);
      assert.deepEqual(await during('RUNNING', true), DRAWN);
    });

    test(`${tag}: a config error names its row, then its option`, async () => {
      const { hasMessage, notice } = await mount(tag, [TEST_ENTITY, { entity: LATE, decimal: -1 }])('RUNNING', true);
      assert.equal(hasMessage, true);
      assert.match(notice, /^sensor\.late · decimal · /);
    });

    test(`${tag}: the first row at fault, a row without an entity being skipped`, async () => {
      const faults = [
        { entity: LATE, decimal: -1 },
        { entity: TEST_ENTITY, decimal: -1 },
      ];
      const { notice, drawn } = await mount(tag, [{ name: 'x' }, ...faults])('RUNNING', true);
      assert.match(notice, /^sensor\.late · decimal · /);
      assert.equal(drawn.length, faults.length);
    });
  }
});
