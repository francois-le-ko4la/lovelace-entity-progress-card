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

const cardTag = () => ['entity-progress-card', 'entity-progress-card-dev'].find((t) => customElements.get(t));

// Each element on its own device: same-device lookups find only its siblings.
const hassFor = ([entity, state, attributes, , siblings = []], count) => {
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
  const ids = Array.from({ length: count }, (_, index) => `${entity}_${index}`);
  ids.forEach((entityId, index) => {
    add(entityId, `device_${index}`, state, attributes);
    for (const [siblingId, value, attrs] of siblings) add(`${siblingId}_${index}`, `device_${index}`, value, attrs);
  });
  return { ids, hass: makeHass({ states, entities, devices }) };
};

const mountCards = (ids, options, hass) =>
  ids.map((entityId) => {
    const tag = cardTag();
    const card = document.createElement(tag);
    card.setConfig({ type: `custom:${tag}`, entity: entityId, ...options });
    document.body.appendChild(card);
    card.hass = hass;
    return card;
  });

window.epbIdleMount = (name) => {
  document.body.replaceChildren();
  const { ids, hass } = hassFor(IDLE[name], IDLE_CARDS);
  try {
    mountCards(ids, IDLE[name][3], hass);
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

// The style group: a layout per scenario, fed and updated while benchmark.js
// reads Chromium's own style, layout and script counters.
const POWER = ['sensor.style', '40', { unit_of_measurement: '%' }];
const STYLE = {
  plain: [...POWER, {}],
  vertical: [...POWER, { layout: 'vertical' }],
  marks: [...POWER, { watermark: { low: 20, high: 80 }, bar_size: 'large' }],
  center_zero: [...POWER, { center_zero: true, min_value: -100, max_value: 100 }],
  ring: [...POWER, { bar_position: 'icon' }],
  'ring gradient': [...POWER, { bar_position: 'icon', bar_effect: 'gradient' }],
  'ring theme': [...POWER, { bar_position: 'icon', theme: 'optimal_when_high', bar_color_mode: 'rainbow' }],
  'ring center_zero': [...POWER, { bar_position: 'icon', center_zero: true, min_value: -100, max_value: 100 }],
  'ring segments': [...POWER, { bar_position: 'icon', bar_segments: 10 }],
  // Drawn with flat ends by a release that ignores radius on the ring.
  'ring radius': [...POWER, { bar_position: 'icon', bar_effect: 'radius' }],
};
let styled = null;

window.epbStyleScenarios = () => Object.keys(STYLE);

// Null once painted, else why this release cannot draw it.
window.epbStyleMount = async (name, count) => {
  document.body.replaceChildren();
  const options = STYLE[name][3];
  const { ids, hass } = hassFor(STYLE[name], count);
  try {
    styled = { ids, hass, cards: mountCards(ids, options, hass) };
  } catch (error) {
    return String(error?.message ?? error).slice(0, 120);
  }
  await flushFrames();
  const ring = options.bar_position === 'icon';
  return ring && !styled.cards[0].shadowRoot.querySelector('.ring-fill') ? 'no ring in this release' : null;
};

window.epbStyleClear = async () => {
  document.body.replaceChildren();
  await flushFrames();
};

// Every card's own entity moves, a frame painted after each update.
window.epbStyleUpdate = async (updates) => {
  for (let i = 0; i < updates; i++) {
    const states = { ...styled.hass.states };
    for (const id of styled.ids) states[id] = { ...states[id], state: String(10 + ((i * 7) % 80)) };
    styled.hass = { ...styled.hass, states };
    for (const card of styled.cards) card.hass = styled.hass;
    await flushFrames();
  }
};

// One value change, left to play out: the caller waits for the window's end.
window.epbStyleChange = async (index) => {
  const states = { ...styled.hass.states };
  for (const id of styled.ids) states[id] = { ...states[id], state: index % 2 ? '85' : '15' };
  styled.hass = { ...styled.hass, states };
  for (const card of styled.cards) card.hass = styled.hass;
  await flushFrames();
};

// Frames of one change over the window. Apart from the timed changes: asking
// for every frame costs main-thread time of its own.
window.epbStyleFrames = async (index, windowMs) => {
  await window.epbStyleChange(index);
  return new Promise((resolve) => {
    const start = performance.now();
    let frames = 0;
    const count = (now) => {
      if (now - start >= windowMs) return resolve(frames);
      frames++;
      return requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
  });
};

// An idle- or style-only run records it too: the report drops a run without one.
window.epbHarnessVersion = HARNESS_VERSION;
