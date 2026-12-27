/*
 * What Home Assistant sends is typed, never checked: an integration, a user
 * setting or a new release can hand over a value of another kind (a number
 * format unknown to the card blanked a whole dashboard, #66; a unit that is not
 * a string broke the editor, #72). Whatever comes, every card type still draws.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass } from '../../ha-stubs.js';
import '../../../src/index.js';
import { HassProviderSingleton, type HomeAssistant } from '../../../src/utils/hass-provider.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };
type Tree = Record<string, unknown>;

const SENSOR = 'sensor.odd';
const TIMER = 'timer.odd';
const NUMBER = 'number.odd';
const LIGHT = 'light.odd';

const entity = (entityId: string, state: string, attributes: Tree) => ({
  entity_id: entityId,
  state,
  attributes: { friendly_name: entityId, ...attributes },
  last_changed: '2026-01-01T00:00:00Z',
  last_updated: '2026-01-01T00:00:00Z',
});

const oddHass = (path: string[] = [], value?: unknown) => {
  const hass = makeHass({
    states: {
      [SENSOR]: entity(SENSOR, '42', { unit_of_measurement: '%', device_class: 'battery' }),
      [TIMER]: entity(TIMER, 'active', { duration: '0:10:00', remaining: '0:05:00' }),
      [NUMBER]: entity(NUMBER, '4', { min: 0, max: 10 }),
      [LIGHT]: entity(LIGHT, 'on', { brightness: 120, rgb_color: [1, 2, 3] }),
    },
  });
  const leaf = path.at(-1);
  if (leaf === undefined) return hass;
  const parent = path.slice(0, -1).reduce<Tree>((node, key) => node[key] as Tree, hass);
  parent[leaf] = value;
  return hass;
};

const CARD = 'entity-progress-card';
const CARDS: [string, Tree][] = [
  [CARD, { entity: SENSOR, state_content: ['state', 'last_changed', 'last_updated'], trend_indicator: true }],
  [CARD, { entity: SENSOR, bar_position: 'icon', theme: 'optimal_when_high', bar_color_mode: 'rainbow' }],
  [CARD, { entity: TIMER }],
  [CARD, { entity: NUMBER, max_value: { entity: NUMBER, attribute: 'max' } }],
  [CARD, { entity: LIGHT, bar_stack: { entities: [{ entity: SENSOR }] } }],
  ['entity-progress-badge', { entity: SENSOR }],
  ['entity-progress-card-template', { entity: SENSOR, name: 'x', percent: '{{ 1 }}' }],
  ['entity-progress-feature', { entity: SENSOR }],
  ['entity-progress-multi-card', { entities: [SENSOR, TIMER] }],
];

const ODD_VALUES = [undefined, null, '', 0, NaN, true, {}, ['a'], 'constructor', '1e999'];
const statePaths = (entityId: string, ...attributes: string[]) => [
  ...['state', 'last_changed', 'last_updated', 'attributes'].map((key) => ['states', entityId, key]),
  ...['friendly_name', 'icon', ...attributes].map((key) => ['states', entityId, 'attributes', key]),
];
const ODD_PATHS: [string[], unknown[]][] = [
  ...['states', 'entities', 'devices', 'areas', 'locale', 'config', 'themes'].map((key): [string[], unknown[]] => [
    [key],
    [undefined, null, {}],
  ]),
  ...[
    ['language'],
    ['locale', 'number_format'],
    ['config', 'version'],
    ...statePaths(SENSOR, 'unit_of_measurement', 'device_class'),
    ...statePaths(TIMER, 'duration', 'remaining', 'finishes_at'),
    ...statePaths(NUMBER, 'min', 'max', 'step'),
    ...statePaths(LIGHT, 'brightness', 'rgb_color'),
  ].map((path): [string[], unknown[]] => [path, ODD_VALUES]),
];

// First with the odd data, then handed it once already drawn.
const draw = async (tag: string, config: Tree, path: string[], value: unknown) => {
  for (const isUpdate of [false, true]) {
    // Shared by every card: a crash would leave the odd data to the next case.
    HassProviderSingleton.getInstance().hass = oddHass() as unknown as HomeAssistant;
    const el = document.createElement(tag) as CardEl;
    el.setConfig?.({ type: `custom:${tag}`, ...config });
    el.hass = isUpdate ? oddHass() : oddHass(path, value);
    document.body.appendChild(el);
    if (isUpdate) el.hass = oddHass(path, value);
    await flushFrames();
    assert.ok(el.shadowRoot?.childElementCount, 'nothing drawn');
    el.remove();
  }
};

describe('odd data from Home Assistant', () => {
  for (const [path, values] of ODD_PATHS) {
    const [root, entityId] = path;
    const isRead = (config: Tree) => root !== 'states' || !entityId || JSON.stringify(config).includes(entityId);
    test(`${path.join(' › ')}: every card still draws`, async () => {
      for (const [tag, config] of CARDS.filter(([, cardConfig]) => isRead(cardConfig))) {
        for (const value of values) {
          await assert.doesNotReject(
            draw(tag, config, path, value),
            `${tag} with ${JSON.stringify(value) ?? 'undefined'}`,
          );
        }
      }
    });
  }
});
