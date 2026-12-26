/*
 * Below Chrome 111, Firefox 113 and Safari 16.2 there is no color-mix(), and a
 * single one voids the whole bar. The support is read once, at load time:
 * hence the dynamic imports, after the stub.
 */
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import type { HomeAssistant } from '../../../src/utils/hass-provider.js';
import type { Config } from '../../../src/utils/types.js';

const stateOf = (value: number) => ({ state: String(value), attributes: {} });

describe('without color-mix()', () => {
  before(() => {
    Object.assign(globalThis, { CSS: { supports: () => false } });
  });

  test('interpolate takes the color of the zone the value is in', async () => {
    const { ThemeManager } = await import('../../../src/card/color/theme-manager.js');
    const theme = new ThemeManager();
    theme.configure({ theme: 'light', customTheme: null, interpolate: true });
    for (const value of [30, 45]) {
      theme.value = value; // steps at 25 and 50
      assert.equal(theme.iconColor, '#877F67');
    }
    theme.value = 55;
    assert.equal(theme.iconColor, '#C3B382');
  });

  test('bar_stack entities without a color take the main one', async () => {
    const { EntityCollectionHelper } = await import('../../../src/card/color/entity-collection.js');
    const { HassProviderSingleton } = await import('../../../src/utils/hass-provider.js');
    HassProviderSingleton.getInstance().hass = {
      states: { 'sensor.a': stateOf(30), 'sensor.b': stateOf(20), 'sensor.c': stateOf(10) },
    } as unknown as HomeAssistant;
    const stack = new EntityCollectionHelper();
    stack.configure({
      entity: 'sensor.a',
      centerZero: { enabled: false },
      bar_stack: { mode: 'stacked', entities: [{ entity: 'sensor.b' }, { entity: 'sensor.c', color: '#00ff00' }] },
    } as unknown as Config);
    stack.refreshAll(null);
    assert.equal(
      stack.getEntitiesColor('#0000ff', 0.6, 100),
      'linear-gradient(var(--fx-dir), #0000ff 40.00%, #0000ff 70.00%, #0000ff 70.00%, #0000ff 90.00%, #00ff00 90.00%, #00ff00 100.00%)',
    );
  });
});
