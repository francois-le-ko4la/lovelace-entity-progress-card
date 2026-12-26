/*
 * bar_stack with center_zero: each arm grows away from the zero, and so do its
 * colors. The negative one used the positive's direction and hid all but one.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { EntityCollectionHelper } from '../../../src/card/color/entity-collection.js';
import { HassProviderSingleton, type HomeAssistant } from '../../../src/utils/hass-provider.js';
import type { Config } from '../../../src/utils/types.js';

const stateOf = (value: number) => ({ state: String(value), attributes: {} });

const divergingOf = (mode: string) => {
  HassProviderSingleton.getInstance().hass = {
    states: { 'sensor.a': stateOf(10), 'sensor.b': stateOf(30), 'sensor.c': stateOf(20) },
  } as unknown as HomeAssistant;
  const stack = new EntityCollectionHelper();
  stack.configure({
    entity: 'sensor.a',
    centerZero: { enabled: true },
    bar_stack: {
      mode,
      entities: [
        { entity: 'sensor.b', subtract: true, color: '#ff0000' },
        { entity: 'sensor.c', subtract: true, color: '#00ff00' },
      ],
    },
  } as unknown as Config);
  stack.refreshAll(null);
  return stack.getDivergingGradients('#0000ff', { min: -100, max: 100, zeroValue: 0 });
};

describe('bar_stack with center_zero', () => {
  for (const mode of ['stacked', 'proportional']) {
    test(`${mode}: each arm's colors run away from the zero`, () => {
      const arms = divergingOf(mode);
      assert.match(arms?.posGradient ?? '', /^linear-gradient\(var\(--fx-dir\), #0000ff /);
      assert.equal(
        arms?.negGradient,
        'linear-gradient(var(--fx-dir-rev), #ff0000 50.00%, #ff0000 80.00%, #00ff00 80.00%, #00ff00 100.00%)',
      );
    });
  }
});

describe('bar_stack entities without a color', () => {
  const shadesOf = (count: number) => {
    const ids = Array.from({ length: count }, (_, i) => `sensor.e${i}`);
    HassProviderSingleton.getInstance().hass = {
      states: Object.fromEntries(['sensor.main', ...ids].map((id) => [id, stateOf(10)])),
    } as unknown as HomeAssistant;
    const stack = new EntityCollectionHelper();
    stack.configure({
      entity: 'sensor.main',
      centerZero: { enabled: false },
      bar_stack: { mode: 'stacked', entities: ids.map((entity) => ({ entity })) },
    } as unknown as Config);
    stack.refreshAll(null);
    const gradient = stack.getEntitiesColor('#0000ff', 1, 100) ?? '';
    // Two stops an entity: one shade each.
    return [...gradient.matchAll(/black (\d+)%/g)].map(([, percent]) => Number(percent)).filter((_, i) => i % 2 === 0);
  };

  test('each takes a darker shade than the one before, none the main color', () => {
    assert.deepEqual(shadesOf(1), [50]);
    assert.deepEqual(shadesOf(2), [25, 50]);
    assert.deepEqual(shadesOf(3), [17, 33, 50]);
  });
});
