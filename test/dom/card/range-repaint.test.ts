/*
 * A Jinja min_value/max_value lands after the first paint. The push repaints
 * all that follows the value, badge and error look included, not the bar and
 * its text alone: the rest waited for the entity's next change.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { HassProviderSingleton, type HomeAssistant } from '../../../src/utils/hass-provider.js';
import { CARD } from '../../../src/utils/parameters.js';
import '../../../src/index.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };
type Push = (message: { result?: unknown; error?: string }) => void;
type Hass = Record<string, unknown> & { connection: Record<string, unknown> };

const RENDER_MS = 120;
const TEMPLATE = '{{ limit }}';
const BADGE_SHOWN = `${CARD.style.dynamic.show}-${CARD.htmlStructure.elements.badge.container.class}`;

const mount = async () => {
  let send: Push | undefined;
  const hass = makeHass() as Hass;
  hass.connection.connected = true;
  (hass.states as Record<string, { state: string }>)[TEST_ENTITY].state = '42';
  hass.connection.subscribeMessage = (callback: Push) => {
    send = callback;
    return Promise.resolve(() => undefined);
  };
  HassProviderSingleton.getInstance().hass = hass as unknown as HomeAssistant;
  const el = document.createElement('entity-progress-card') as CardEl;
  el.setConfig?.({
    type: 'custom:entity-progress-card',
    entity: TEST_ENTITY,
    max_value: { jinja: TEMPLATE },
  });
  document.body.appendChild(el);
  el.hass = hass;
  await flushFrames();
  const push = async (message: Parameters<Push>[0]) => {
    assert.ok(send, 'max_value is subscribed');
    send(message);
    await new Promise((resolve) => {
      setTimeout(resolve, RENDER_MS);
    });
    await flushFrames();
  };
  const classes = () => (el.shadowRoot?.querySelector('ha-card') as HTMLElement).classList;
  return { push, classes };
};

describe('a Jinja max_value repaints all that follows the value', () => {
  test('refused: the badge and the error look come at once', async () => {
    const { push, classes } = await mount();
    assert.equal(classes().contains(BADGE_SHOWN), false);
    await push({ error: 'UndefinedError' });
    assert.equal(classes().contains(BADGE_SHOWN), true);
    assert.equal(classes().contains(CARD.style.dynamic.secondaryInfoError), true);
  });

  test('no number, then a good one: they come, then go', async () => {
    const { push, classes } = await mount();
    await push({ result: 'unavailable' });
    assert.equal(classes().contains(BADGE_SHOWN), true);
    await push({ result: 100 });
    assert.equal(classes().contains(BADGE_SHOWN), false);
    assert.equal(classes().contains(CARD.style.dynamic.secondaryInfoError), false);
  });
});
