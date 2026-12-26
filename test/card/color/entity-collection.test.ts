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
