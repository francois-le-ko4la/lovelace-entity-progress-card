/*
 * What an entity's domain, device class and state make of it: the default
 * color (HA's own state-color variables), the value kind, and whether an
 * icon may animate. Every expected color is a real HA theme variable, built
 * with the same name helper the card uses.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { EntityHelper, durationFactorOf, hasUsableHistory } from '../../../src/card/values/entity-helper.js';
import { isStateActive, isToggleDomain } from '../../../src/card/values/ha-state.js';
import { HassProviderSingleton } from '../../../src/utils/hass-provider.js';
import { isToggleDomainEntity } from '../../../src/card/config/schema.js';
import { stateColorName } from '../../../src/utils/ha-context.js';

const entities: Record<string, { state: string; attributes?: Record<string, unknown> }> = {
  'light.on': { state: 'on', attributes: { brightness: 255 } },
  'light.off': { state: 'off' },
  'light.red': { state: 'on', attributes: { rgb_color: [255, 0, 0] } },
  'light.pastel': { state: 'on', attributes: { rgb_color: [255, 200, 200] } },
  'light.white': { state: 'on', attributes: { rgb_color: [255, 255, 255] } },
  'light.broken': { state: 'on', attributes: { rgb_color: 'red' } },
  'cover.open': { state: 'open', attributes: { current_position: 0 } },
  'cover.closed': { state: 'closed', attributes: { current_position: 0 } },
  'fan.on': { state: 'on', attributes: { percentage: 0 } },
  'fan.off': { state: 'off' },
  'climate.heat': { state: 'heat' },
  'climate.heat_cool': { state: 'heat_cool' },
  'climate.auto': { state: 'auto' },
  'climate.off': { state: 'off' },
  'timer.active': {
    state: 'active',
    attributes: { duration: '0:10:00', finishes_at: new Date(Date.now() + 60000).toISOString() },
  },
  'timer.idle': { state: 'idle', attributes: { duration: '0:10:00' } },
  'timer.unheard_of': { state: 'snoozed', attributes: { duration: '0:10:00' } },
  'sensor.battery_low': { state: '29', attributes: { device_class: 'battery' } },
  'sensor.battery_medium': { state: '30', attributes: { device_class: 'battery' } },
  'sensor.battery_high': { state: '70', attributes: { device_class: 'battery' } },
  'sensor.temperature': { state: '21', attributes: { device_class: 'temperature' } },
  'sensor.uptime': { state: '42', attributes: { device_class: 'duration', unit_of_measurement: 's' } },
  'sensor.filter_left': { state: '132', attributes: { unit_of_measurement: 'h' } },
  'binary_sensor.daylight': { state: 'on', attributes: { device_class: 'light' } },
  'binary_sensor.gas': { state: 'on', attributes: { device_class: 'gas' } },
  'lock.front': { state: 'locked' },
  'switch.plug': { state: 'on' },
  'group.lights': { state: 'on', attributes: { entity_id: ['light.on', 'light.off'] } },
  'group.mixed': { state: 'on', attributes: { entity_id: ['light.on', 'switch.plug'] } },
  'input_number.level': { state: '5', attributes: { min: 0, max: 10 } },
  'number.level': { state: '5', attributes: { min: 0, max: 10 } },
  'counter.visits': { state: '3', attributes: { minimum: 0, maximum: 9 } },
};

HassProviderSingleton.getInstance().hass = {
  states: Object.fromEntries(
    Object.entries(entities).map(([id, { state, attributes = {} }]) => [id, { entity_id: id, state, attributes }]),
  ),
  locale: { language: 'en', number_format: 'comma_decimal' },
  config: { unit_system: { temperature: '°C' } },
  entities: {},
  devices: {},
  areas: {},
  floors: {},
} as never;

const helperFor = (entityId: string, attribute?: string): EntityHelper => {
  const helper = new EntityHelper();
  helper.entityId = entityId;
  if (attribute) helper.attribute = attribute;
  helper.refresh();
  return helper;
};

const cssVar = (...parts: string[]) => `var(${stateColorName(...parts)})`;
const UPTIME = 'sensor.uptime';
const FILTER_LEFT = 'sensor.filter_left';
const TEMPERATURE = 'sensor.temperature';
const INPUT_NUMBER = 'input_number.level';
const TIMER_IDLE = 'timer.idle';

// state_color.ts domainColorProperties, nested as computeCssVariable does.
const haChain = (domain: string, state: string, deviceClass?: string) => {
  const activeKey = isStateActive(domain, state) ? 'active' : 'inactive';
  const names = [
    ...(deviceClass ? [stateColorName(domain, deviceClass, state)] : []),
    stateColorName(domain, state),
    stateColorName(domain, activeKey),
    stateColorName(activeKey),
  ];
  return names.reduceRight((fallback, name) => `var(${name}${fallback ? `, ${fallback}` : ''})`, '');
};

describe('defaultColor - HA state colors, every candidate nested as on a Tile', () => {
  const cases: [string, string | null][] = [
    ['light.on', haChain('light', 'on')],
    ['light.off', haChain('light', 'off')],
    // the tile's rule: the light's own color, lifted when too pale to read
    ['light.red', '#ff0000'],
    ['light.pastel', '#ff9999'],
    ['light.white', '#e1e1e1'],
    ['light.broken', haChain('light', 'on')],
    ['cover.open', haChain('cover', 'open')],
    ['cover.closed', haChain('cover', 'closed')],
    ['fan.on', haChain('fan', 'on')],
    ['fan.off', haChain('fan', 'off')],
    ['climate.heat', haChain('climate', 'heat')],
    ['climate.heat_cool', haChain('climate', 'heat_cool')],
    ['climate.auto', haChain('climate', 'auto')],
    ['climate.off', haChain('climate', 'off')],
    ['timer.active', haChain('timer', 'active')],
    [TIMER_IDLE, haChain('timer', 'idle')],
    ['sensor.battery_low', cssVar('sensor', 'battery', 'low')],
    ['sensor.battery_medium', cssVar('sensor', 'battery', 'medium')],
    ['sensor.battery_high', cssVar('sensor', 'battery', 'high')],
    [TEMPERATURE, null],
    ['binary_sensor.daylight', haChain('binary_sensor', 'on', 'light')],
    ['binary_sensor.gas', haChain('binary_sensor', 'on', 'gas')],
    ['lock.front', haChain('lock', 'locked')],
    ['switch.plug', haChain('switch', 'on')],
    ['group.lights', haChain('light', 'on')],
    ['group.mixed', haChain('group', 'on')],
  ];
  for (const [entityId, expected] of cases) {
    test(entityId, () => assert.equal(helperFor(entityId).defaultColor, expected));
  }

  test('a variable only a user theme defines still gets its chance', () => {
    assert.match(String(helperFor('light.off').defaultColor), /^var\(--state-light-off-color, /);
  });
});

describe('valueKind - how value, min and max are read', () => {
  const cases: [string, string, string?][] = [
    [TIMER_IDLE, 'timer'],
    ['counter.visits', 'counter'],
    ['number.level', 'number'],
    [INPUT_NUMBER, 'number'],
    [UPTIME, 'duration'],
    [UPTIME, 'default', 'unit_of_measurement'],
    [FILTER_LEFT, 'duration'],
    [TEMPERATURE, 'default'],
    ['light.on', 'default'],
  ];
  for (const [entityId, expected, attribute] of cases) {
    test(`${entityId}${attribute ? ` (${attribute})` : ''}`, () =>
      assert.equal(helperFor(entityId, attribute).valueKind, expected));
  }

  test('a timer state the card does not know reads as an idle one, without throwing', () => {
    const readingOf = (entityId: string) => ({ ...helperFor(entityId).reading, state: null });
    assert.deepEqual(readingOf('timer.unheard_of'), readingOf(TIMER_IDLE));
  });

  test('input_number reads its own min and max', () => {
    assert.deepEqual(helperFor(INPUT_NUMBER).reading, { kind: 'ranged', current: 5, min: 0, max: 10 });
  });
});

describe('durationFactorOf - a recorded duration brought to the working unit', () => {
  const cases: [string, string | undefined, number][] = [
    [FILTER_LEFT, 'min', 60],
    [FILTER_LEFT, 'timer', 3600],
    [FILTER_LEFT, '%', 1],
    [TEMPERATURE, 'min', 1],
  ];
  for (const [entityId, unit, expected] of cases) {
    test(`${entityId} as ${unit}`, () => assert.equal(durationFactorOf(entityId, unit), expected));
  }
});

describe('isStateActive - HA state_active.ts', () => {
  const cases: [string, string, boolean][] = [
    ['light', 'on', true],
    ['light', 'off', false],
    ['cover', 'closed', false],
    ['cover', 'opening', true],
    ['lock', 'locked', false],
    ['vacuum', 'docked', false],
    ['media_player', 'standby', false],
    ['media_player', 'idle', true],
    ['alert', 'off', true],
    ['alert', 'idle', false],
    ['timer', 'paused', false],
    ['timer', 'active', true],
    ['button', '2026-01-01T00:00:00Z', true],
    ['sensor', 'unavailable', false],
  ];
  for (const [domain, state, expected] of cases) {
    test(`${domain} ${state}`, () => assert.equal(isStateActive(domain, state), expected));
  }
});

describe('isToggleDomain - where the tile card icon toggles by default', () => {
  test('toggles', () => {
    for (const domain of ['light', 'switch', 'valve', 'group', 'button', 'input_button', 'scene'])
      assert.equal(isToggleDomain(domain), true, domain);
  });
  test('does not', () => {
    for (const domain of ['climate', 'cover', 'media_player', 'script', 'vacuum', 'water_heater', 'sensor'])
      assert.equal(isToggleDomain(domain), false, domain);
  });
});

describe('default icon tap follows the tile card', () => {
  test('a light toggles, a climate does not', () => {
    assert.equal(isToggleDomainEntity('light.on'), true);
    assert.equal(isToggleDomainEntity('climate.living_room'), false);
  });
});

describe('hasUsableHistory follows the value kind', () => {
  test('input_number keeps a history like number', () => {
    assert.equal(hasUsableHistory(INPUT_NUMBER), true);
  });
});
