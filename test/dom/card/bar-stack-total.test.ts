/*
 * bar_stack on an entity that brings its own range (a number, a counter): the
 * bar is drawn from the stack's total, as with a sensor, not from the main
 * entity alone.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass } from '../../ha-stubs.js';
import '../../../src/index.js';

type CardEl = HTMLElement & {
  setConfig?: (c: unknown) => void;
  hass?: unknown;
  _cardView?: { drawnFrom: { value: number; min: number; max: number }; percent: number };
};

const NUMBER_HELPER = 'input_number.main';
const MAIN = ['sensor.main', NUMBER_HELPER, 'number.main', 'counter.main'];

const stateOf = (entityId: string, state: number, range = {}) => ({
  entity_id: entityId,
  state: String(state),
  attributes: { friendly_name: entityId, ...range },
});

const drawn = async (entity: string, option: Record<string, unknown>, main = 800) => {
  const el = document.createElement('entity-progress-card') as CardEl;
  el.setConfig?.({ type: 'custom:entity-progress-card', entity, ...option });
  document.body.appendChild(el);
  const own = entity.startsWith('counter.') ? { minimum: 0, maximum: 2000 } : { min: 0, max: 2000 };
  el.hass = makeHass({
    states: {
      [entity]: stateOf(entity, main, entity.startsWith('sensor.') ? {} : own),
      'sensor.b': stateOf('sensor.b', 600),
      'sensor.c': stateOf('sensor.c', 400),
    },
  });
  await flushFrames();
  const { value, min, max } = el._cardView?.drawnFrom ?? {};
  return { value, min, max, percent: Math.round(el._cardView?.percent ?? NaN) };
};

const both = [{ entity: 'sensor.b' }, { entity: 'sensor.c' }];
const minus = [
  { entity: 'sensor.b', subtract: true },
  { entity: 'sensor.c', subtract: true },
];

for (const entity of MAIN) {
  describe(`bar_stack on ${entity}`, () => {
    for (const mode of ['stacked', 'proportional', 'net']) {
      test(`${mode}: the total, on max_value`, async () => {
        assert.deepEqual(await drawn(entity, { max_value: 3000, bar_stack: { mode, entities: both } }), {
          value: 1800,
          min: 0,
          max: 3000,
          percent: 60,
        });
      });
    }

    test('net: subtracted entities leave the total', async () => {
      const option = { max_value: 1000, bar_stack: { mode: 'net', entities: minus } };
      assert.deepEqual(await drawn(entity, option, 1500), { value: 500, min: 0, max: 1000, percent: 50 });
    });

    for (const mode of ['stacked', 'net']) {
      test(`${mode} with center_zero: the balance, below zero`, async () => {
        const option = { min_value: -1000, max_value: 1000, center_zero: true, bar_stack: { mode, entities: minus } };
        assert.deepEqual(await drawn(entity, option, 500), { value: -500, min: -1000, max: 1000, percent: -50 });
      });
    }
  });
}

describe('without max_value', () => {
  test("the main entity's own range stays the scale", async () => {
    assert.deepEqual(await drawn(NUMBER_HELPER, { bar_stack: { entities: both } }), {
      value: 1800,
      min: 0,
      max: 2000,
      percent: 90,
    });
  });

  test('without a stack, the entity alone is drawn', async () => {
    assert.deepEqual(await drawn(NUMBER_HELPER, {}), { value: 800, min: 0, max: 2000, percent: 40 });
  });
});

describe('lights, one of them off', () => {
  const light = (entityId: string, state: string, brightness: number | null) => ({
    entity_id: entityId,
    state,
    attributes: { friendly_name: entityId, brightness },
  });
  const shown = async (main: string, listed: string) => {
    const el = document.createElement('entity-progress-card') as CardEl;
    const entity = 'light.main';
    el.setConfig?.({ type: 'custom:entity-progress-card', entity, bar_stack: { entities: [{ entity: 'light.b' }] } });
    document.body.appendChild(el);
    const of = (id: string, state: string) => light(id, state, state === 'on' ? 255 : null);
    el.hass = makeHass({ states: { [entity]: of(entity, main), 'light.b': of('light.b', listed) } });
    await flushFrames();
    const bar = el.shadowRoot?.querySelector('[role="progressbar"]');
    const isEmpty = el.shadowRoot?.querySelector('ha-card')?.classList.contains('no-value');
    el.remove();
    return { now: bar?.getAttribute('aria-valuenow'), isEmpty };
  };

  test('the main one off leaves the total, as a listed one does', async () => {
    const drawnFull = { now: '100', isEmpty: false };
    assert.deepEqual(await shown('off', 'on'), drawnFull);
    assert.deepEqual(await shown('on', 'off'), drawnFull);
  });

  test('all off: the state, no value', async () => {
    assert.deepEqual(await shown('off', 'off'), { now: '0', isEmpty: true });
  });
});
