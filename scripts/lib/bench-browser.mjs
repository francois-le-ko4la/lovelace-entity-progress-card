// The Chromium run: bundled as a classic script and injected into a blank
// page after the card bundle; benchmark.js calls window.epbBench().
import { runScenarios, HARNESS_VERSION } from './bench-scenarios.mjs';
import { makeHass } from '../../test/ha-stubs.js';

// Two frames: the card's writes land in the first, layout and paint follow.
const flushFrames = () =>
  new Promise((resolve) => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.body.getBoundingClientRect();
        resolve();
      }),
    );
  });

// Headless Chromium keeps its vsync: a frame waits about 16 ms for nothing.
// Timed instead: the synchronous part, then the frame from its first callback
// (queued before the card's) to a forced layout after the card's.
const timeWithFrame = async (act) => {
  let frameStarted = 0;
  requestAnimationFrame(() => {
    frameStarted = performance.now();
  });
  const started = performance.now();
  await act();
  const sync = performance.now() - started;
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      document.body.getBoundingClientRect();
      resolve(sync + performance.now() - frameStarted);
    });
  });
};

window.epbBench = (options) =>
  runScenarios({
    ...options,
    flushFrames,
    timeWithFrame,
    gc: window.gc,
    // Exact only with --enable-precise-memory-info, which benchmark.js passes.
    heapUsed: performance.memory ? () => performance.memory.usedJSHeapSize : undefined,
  });

// The idle group: animations in their running state, left alone while
// benchmark.js reads the main thread's time through the DevTools protocol.
// [entity, state, attributes, options, same-device siblings]
const IDLE = {
  'icon_animation ping': ['switch.ping', 'on', {}, { icon_animation: 'ping' }],
  'icon_animation reveal': ['switch.reveal', 'on', {}, { icon_animation: 'reveal' }],
  'icon_animation washing_machine': [
    'sensor.washer',
    '100',
    { unit_of_measurement: 'W' },
    { icon_animation: 'washing_machine', max_value: 1000 },
    [['sensor.washer_status', 'run', {}]],
  ],
  'icon_animation battery_charging': [
    'sensor.battery',
    '50',
    { unit_of_measurement: '%', device_class: 'battery' },
    { icon_animation: 'battery_charging' },
    [['binary_sensor.battery_charging', 'on', { device_class: 'battery_charging' }]],
  ],
  'bar_effect wave': [
    'sensor.tank',
    '50',
    { unit_of_measurement: '%' },
    { bar_effect: 'wave', bar_orientation: 'up', bar_position: 'background' },
  ],
  'bar_effect boil': [
    'sensor.kettle',
    '50',
    { unit_of_measurement: '%' },
    { bar_effect: 'boil', bar_orientation: 'up', bar_position: 'background' },
  ],
  'alert_when ping card': [
    'sensor.alert_card',
    '10',
    { unit_of_measurement: '%' },
    { alert_when: { below: 25, animation: 'ping' } },
  ],
  'alert_when ping label': [
    'sensor.alert_label',
    '10',
    { unit_of_measurement: '%' },
    { alert_when: { below: 25, animation: 'ping', highlight: 'label', label: 'Low' } },
  ],
  'alert_when blink': [
    'sensor.alert_blink',
    '10',
    { unit_of_measurement: '%' },
    { alert_when: { below: 25, animation: 'blink' } },
  ],
  'alert_when blink background': [
    'sensor.alert_blink_background',
    '10',
    { unit_of_measurement: '%' },
    { alert_when: { below: 25, animation: 'blink', highlight: 'background' } },
  ],
};
const IDLE_CARDS = 20;

// Each element on its own device: same-device lookups find only its siblings.
window.epbIdleMount = (name) => {
  document.body.replaceChildren();
  const tag = ['entity-progress-card', 'entity-progress-card-dev'].find((t) => customElements.get(t));
  const [entity, state, attributes, options, siblings = []] = IDLE[name];
  const now = new Date().toISOString();
  const states = {};
  const entities = {};
  const devices = {};
  const add = (entityId, deviceId, value, attrs) => {
    states[entityId] = {
      entity_id: entityId,
      state: value,
      attributes: { friendly_name: entityId, ...attrs },
      last_changed: now,
      last_updated: now,
    };
    entities[entityId] = { entity_id: entityId, device_id: deviceId };
    devices[deviceId] = { id: deviceId, name: deviceId };
  };
  const ids = Array.from({ length: IDLE_CARDS }, (_, index) => `${entity}_${index}`);
  ids.forEach((entityId, index) => {
    add(entityId, `device_${index}`, state, attributes);
    for (const [siblingId, value, attrs] of siblings) add(`${siblingId}_${index}`, `device_${index}`, value, attrs);
  });
  const hass = makeHass({ states, entities, devices });
  try {
    for (const entityId of ids) {
      const card = document.createElement(tag);
      card.setConfig({ type: `custom:${tag}`, entity: entityId, ...options });
      document.body.appendChild(card);
      card.hass = hass;
    }
  } catch (error) {
    // An option an older release does not know: reported n/a, not a crash.
    return String(error?.message ?? error).slice(0, 120);
  }
  return null;
};

// Running animations, to tell an idle release from one without the effect.
window.epbIdleAnimations = () =>
  [...document.body.children].reduce((count, card) => count + (card.shadowRoot?.getAnimations().length ?? 0), 0);

window.epbIdleScenarios = () => Object.keys(IDLE);

// An idle-only run records it too: the report drops a run without one.
window.epbHarnessVersion = HARNESS_VERSION;
