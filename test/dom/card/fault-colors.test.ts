/*
 * An unreadable entity's icon colour, whichever view reads it: a missing entity
 * keeps its fixed colour, unavailable/unknown follow Tile (#154). Pins that the
 * Card and Template families give the same colour for the same state.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { HassProviderSingleton, type HomeAssistant } from '../../../src/utils/hass-provider.js';
import { CARD } from '../../../src/utils/parameters.js';
import '../../../src/index.js';

type View = { iconColor: string | null; barColor: string | null };
type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown; _cardView?: View };
type Hass = Record<string, unknown> & { states: Record<string, Record<string, unknown>> };

const mount = async (tag: string, config: Record<string, unknown>, hassState: string | null) => {
  const hass = makeHass() as Hass;
  if (hassState === null) Reflect.deleteProperty(hass.states, TEST_ENTITY);
  else hass.states[TEST_ENTITY] = { ...hass.states[TEST_ENTITY], state: hassState };
  HassProviderSingleton.getInstance().hass = hass as unknown as HomeAssistant;

  const el = document.createElement(tag) as CardEl;
  el.setConfig?.({ type: `custom:${tag}`, entity: TEST_ENTITY, ...config });
  document.body.appendChild(el);
  el.hass = hass;
  await flushFrames();
  const view = el._cardView;
  assert.ok(view, `${tag} has no view`);
  return { view, el };
};

const VIEWS = [
  ['entity-progress-card', {}],
  ['entity-progress-card-template', { percent: 50 }],
] as const;

describe('a faulty entity paints the fixed fault colours', () => {
  for (const [tag, config] of VIEWS) {
    test(`${tag}: unavailable`, async () => {
      const { view } = await mount(tag, config, 'unavailable');
      assert.equal(view.iconColor, CARD.style.color.unavailable);
    });

    test(`${tag}: unknown is inactive, as Tile does (#154)`, async () => {
      const { view } = await mount(tag, config, 'unknown');
      assert.equal(view.iconColor, CARD.style.color.inactive);
    });

    test(`${tag}: not found`, async () => {
      const { view } = await mount(tag, config, null);
      assert.equal(view.iconColor, CARD.style.color.notFound);
    });
  }

  // The Template's own Jinja color stays in charge: it can test availability itself.
  for (const state of ['unknown', 'unavailable']) {
    test(`entity-progress-card: ${state} drops color for the inactive one, as Tile does (#154)`, async () => {
      const { view } = await mount('entity-progress-card', { color: 'green' }, state);
      assert.equal(view.iconColor, CARD.style.color.inactive);
    });
  }

  test('the two fault colours differ from each other', () => {
    assert.notEqual(CARD.style.color.unavailable, CARD.style.color.notFound);
  });
});

describe('a custom color shows only while the entity is active, as Tile does (#154)', () => {
  const LIGHT = 'light.test';
  const iconColorFor = async (state: string) => {
    const hass = makeHass() as Hass;
    hass.states[LIGHT] = { entity_id: LIGHT, state, attributes: { brightness: 128 } };
    HassProviderSingleton.getInstance().hass = hass as unknown as HomeAssistant;
    const el = document.createElement('entity-progress-card') as CardEl;
    el.setConfig?.({ type: 'custom:entity-progress-card', entity: LIGHT, color: 'green' });
    document.body.appendChild(el);
    el.hass = hass;
    await flushFrames();
    return el._cardView?.iconColor;
  };

  test('on: the custom color', async () => {
    assert.match(String(await iconColorFor('on')), /green/);
  });

  test('off: the inactive color', async () => {
    assert.equal(await iconColorFor('off'), CARD.style.color.inactive);
  });
});

describe('a full-scale marker has no value to point at on a faulty entity (#154)', () => {
  const hasNoValueClass = async (state: string) => {
    const { el } = await mount('entity-progress-card', { bar_color_mode: 'segment_full', theme: 'battery' }, state);
    return el.shadowRoot?.querySelector('ha-card')?.classList.contains(CARD.style.dynamic.progressBar.noValue);
  };

  for (const state of ['unknown', 'unavailable']) {
    test(`${state}: the marker is hidden`, async () => {
      assert.equal(await hasNoValueClass(state), true);
    });
  }

  test('a readable value keeps its marker', async () => {
    assert.equal(await hasNoValueClass('50'), false);
  });
});
