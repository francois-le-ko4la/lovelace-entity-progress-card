/*
 * The entity's picture replaces the icon, and its corners follow the domain as
 * on Tile: both hang on the class and the attribute the shape gets.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import '../../../src/index.js';

type Hass = Record<string, unknown> & { states: Record<string, { attributes: Record<string, unknown> }> };

const mountCard = async (config: Record<string, unknown>, extra: Record<string, unknown> = {}) => {
  const hass = { ...makeHass(), ...extra } as Hass;
  const state = hass.states[TEST_ENTITY];
  hass.states[TEST_ENTITY] = { ...state, attributes: { ...state.attributes, entity_picture: '/local/picture.png' } };
  const el = document.createElement('entity-progress-card') as HTMLElement & {
    setConfig?: (c: unknown) => void;
    hass?: unknown;
  };
  el.setConfig?.({ type: 'custom:entity-progress-card', entity: TEST_ENTITY, ...config });
  document.body.appendChild(el);
  el.hass = hass;
  await flushFrames();
  await flushFrames();
  const shape = (el.shadowRoot as ShadowRoot).querySelector('.shape') as HTMLElement;
  return { el, hass, shape };
};
const mount = async (...args: Parameters<typeof mountCard>) => (await mountCard(...args)).shape;

describe('entity_picture', () => {
  test('fills the shape, which carries the domain', async () => {
    const shape = await mount({});
    assert.ok(shape.querySelector('img.custom-icon-img'));
    assert.ok(shape.classList.contains('has-picture'));
    assert.equal(shape.getAttribute('data-domain'), TEST_ENTITY.split('.')[0]);
  });

  test('gives way to an icon set in the config', async () => {
    const shape = await mount({ icon: 'mdi:sofa' });
    assert.equal(shape.querySelector('img'), null);
    assert.equal(shape.classList.contains('has-picture'), false);
  });

  test('goes through hassUrl, which signs it', async () => {
    const shape = await mount({}, { hassUrl: (path: string) => `https://ha.local${path}?token=abc` });
    assert.equal(shape.querySelector('img')?.getAttribute('src'), 'https://ha.local/local/picture.png?token=abc');
  });

  test('leaves the icon while hassUrl has no token yet', async () => {
    const shape = await mount({}, { hassUrl: () => '' });
    assert.equal(shape.querySelector('img'), null);
    assert.ok(shape.querySelector('ha-state-icon'));
  });

  test('shows once the token is there, though the entity did not change', async () => {
    let token = '';
    const { el, hass, shape } = await mountCard({}, { hassUrl: (path: string) => (token ? `${path}?${token}` : '') });
    el.hass = { ...hass };
    await flushFrames();
    assert.equal(shape.querySelector('img'), null);
    token = 'abc';
    el.hass = { ...hass };
    await flushFrames();
    assert.equal(shape.querySelector('img')?.getAttribute('src'), '/local/picture.png?abc');
  });

  test('keeps the address as it is when hassUrl refuses it', async () => {
    const hassUrl = () => {
      throw new TypeError('Invalid URL');
    };
    const shape = await mount({}, { hassUrl });
    assert.equal(shape.querySelector('img')?.getAttribute('src'), '/local/picture.png');
  });
});
