import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  contrastTextColor,
  fillStops,
  inkGradient,
  inkRuns,
  relativeLuminance,
  type Rgb,
} from '../../../src/card/color/text-contrast.js';

const rgb = (r: number, g: number, b: number) => ({ r, g, b });

describe('contrastTextColor', () => {
  test('black on bright bars, white on dark ones', () => {
    assert.equal(contrastTextColor(rgb(255, 235, 59)), '#000');
    assert.equal(contrastTextColor(rgb(0, 255, 255)), '#000');
    assert.equal(contrastTextColor(rgb(20, 40, 120)), '#fff');
    assert.equal(contrastTextColor(rgb(0, 0, 0)), '#fff');
  });

  test('luminance spans 0 to 1', () => {
    assert.equal(relativeLuminance(rgb(0, 0, 0)), 0);
    assert.ok(Math.abs(relativeLuminance(rgb(255, 255, 255)) - 1) < 1e-9);
  });

  test('flips at the equal-contrast grey', () => {
    assert.equal(contrastTextColor(rgb(117, 117, 117)), '#fff');
    assert.equal(contrastTextColor(rgb(120, 120, 120)), '#000');
  });
});

const NAMED: Record<string, Rgb> = { navy: rgb(16, 32, 64), yellow: rgb(255, 235, 59), red: rgb(244, 67, 54) };
const rgbOf = (color: string) => NAMED[color] ?? null;
const runsOf = (fill: string) => inkRuns(fillStops(fill), rgbOf);

describe('fillStops', () => {
  test('a plain colour is its own single stop', () => {
    assert.deepEqual(fillStops('var(--blue-color)'), [{ color: 'var(--blue-color)', at: 0 }]);
  });

  test('a gradient: each colour at its place, the direction left out', () => {
    assert.deepEqual(fillStops('linear-gradient(var(--fx-dir), red 0%, #ffeb3b 62.5%)'), [
      { color: 'red', at: 0 },
      { color: '#ffeb3b', at: 62.5 },
    ]);
  });

  test('a nested color-mix stop keeps its commas', () => {
    const mix = 'color-mix(in srgb, var(--a) 40%, var(--b))';
    assert.deepEqual(fillStops(`linear-gradient(var(--fx-dir), red 0%, ${mix} 100%)`)[1], { color: mix, at: 100 });
  });

  test('without places, the colours share the fill', () => {
    assert.deepEqual(fillStops('linear-gradient(red, navy)'), [
      { color: 'red', at: 0 },
      { color: 'navy', at: 100 },
    ]);
  });
});

describe('inkRuns - which ink reads along the fill', () => {
  test('one colour, one ink', () => {
    assert.deepEqual(runsOf('navy'), [{ ink: '#fff', from: 0, to: 100 }]);
  });

  test('a hard edge changes the ink right there', () => {
    assert.deepEqual(runsOf('linear-gradient(var(--fx-dir), navy 0%, navy 30%, yellow 30%, yellow 100%)'), [
      { ink: '#fff', from: 0, to: 30 },
      { ink: '#000', from: 30, to: 100 },
    ]);
  });

  test('a fade changes it where the two inks read alike', () => {
    const [light, dark] = runsOf('linear-gradient(var(--fx-dir), navy 0%, yellow 100%)') ?? [];
    assert.equal(light?.ink, '#fff');
    assert.equal(dark?.ink, '#000');
    assert.equal(light?.to, dark?.from);
    assert.ok(light && light.to > 25 && light.to < 60, `changes at ${light?.to}%`);
  });

  test('two light colours need no change', () => {
    assert.equal(runsOf('linear-gradient(var(--fx-dir), red 0%, yellow 100%)')?.length, 1);
  });

  test('a colour the page cannot compute yet gives nothing', () => {
    assert.equal(runsOf('linear-gradient(var(--fx-dir), navy 0%, var(--later) 100%)'), null);
  });
});

const fillStopTexts = (gradient: string) =>
  gradient
    .slice('linear-gradient('.length, -1)
    .split(/, (?=#|transparent)/)
    .filter((part) => !part.startsWith('var(--ink-dir)'));

// The places of a gradient's stops for a given size, worked out as CSS does.
const EMPTY_FROM_MIDDLE = 'transparent 50';
const placesOf = (gradient: string, sizes: Record<string, number>) => {
  let furthest = -Infinity;
  return fillStopTexts(gradient).map((text) => {
    const [, color = '', place = '0'] = text.match(/^(\S+) (.*)$/) ?? [];
    const plain = place
      .replace(/var\((--[\w-]+)\)/g, (_, name: string) => String(sizes[name]))
      .replace(/%/g, '')
      .replace(/calc/g, '')
      .replace(/clamp\(0, ([^,]+), 1\)/g, 'low(1, high(0, $1))')
      .replace(/min\(/g, 'low(')
      .replace(/max\(/g, 'high(');
    // Arithmetic only, from our own string.
    furthest = Math.max(furthest, Number(new Function('low', 'high', `return ${plain}`)(Math.min, Math.max)));
    return `${color} ${Math.round(furthest * 100) / 100}`;
  });
};
describe('inkGradient - the inks laid out as the bar is', () => {
  const pos = 'var(--pos)';
  const neg = 'var(--neg)';
  const two = [
    { ink: '#fff', from: 0, to: 30 },
    { ink: '#000', from: 30, to: 100 },
  ];
  const one = [{ ink: '#fff', from: 0, to: 100 }];

  test('they end with the fill, and move with it', () => {
    const gradient = inkGradient({ runs: two, size: pos });
    assert.deepEqual(placesOf(gradient, { '--pos': 1 }), [
      '#fff 0',
      '#fff 30',
      '#000 30',
      '#000 100',
      'transparent 100',
    ]);
    assert.deepEqual(placesOf(gradient, { '--pos': 0.4 }).slice(2), ['#000 0', '#000 40', 'transparent 40']);
  });

  test('isStill: the zones stand on the track, the fill uncovers them', () => {
    const gradient = inkGradient({ runs: two, size: pos, isStill: true });
    assert.deepEqual(placesOf(gradient, { '--pos': 0.5 }), [
      '#fff 0',
      '#fff 30',
      '#000 30',
      '#000 50',
      'transparent 50',
    ]);
    assert.deepEqual(placesOf(gradient, { '--pos': 0.2 }).slice(1), [
      '#fff 20',
      '#000 20',
      '#000 20',
      'transparent 20',
    ]);
  });

  test('isStill with center_zero: the same on each half', () => {
    const arm = (size: string) => ({ runs: two, size, isStill: true });
    const below = placesOf(inkGradient(arm(pos), arm(neg)), { '--pos': 0, '--neg': 0.8 });
    assert.deepEqual(below.slice(0, 5), ['transparent 10', '#000 10', '#000 35', '#fff 35', '#fff 50']);
  });

  test('bar_segments: each cell has its inks, a gap has none', () => {
    const gradient = inkGradient({ runs: two, size: pos, cells: 4 });
    // Four cells of 22 and three gaps of 4: 60 % is two cells and 0.4 of one.
    assert.deepEqual(placesOf(gradient, { '--pos': 0.6, '--ink-cell': 22, '--ink-gap': 4 }), [
      ...['transparent 0', '#fff 0', '#fff 22', 'transparent 22'],
      ...['transparent 26', '#fff 26', '#fff 30.4', '#000 30.4', '#000 48', 'transparent 48'],
      ...['transparent 52', '#000 52', '#000 60.8', 'transparent 60.8'],
      ...['transparent 78', '#000 78', '#000 78', 'transparent 78'],
    ]);
  });

  test('center_zero: each arm grows from the middle, the other one empty', () => {
    const gradient = inkGradient({ runs: one, size: pos }, { runs: one, size: neg });
    const above = placesOf(gradient, { '--pos': 0.5, '--neg': 0 });
    assert.deepEqual([above[0], above.at(-1)], [EMPTY_FROM_MIDDLE, 'transparent 75']);
    const below = placesOf(gradient, { '--pos': 0, '--neg': 0.5 });
    assert.deepEqual([below[0], below.at(-1)], ['transparent 25', EMPTY_FROM_MIDDLE]);
  });

  test('a full-scale mode covers the whole bar, whatever the value', () => {
    assert.equal(inkGradient({ runs: one, size: '1' }).includes('var(--pos)'), false);
  });
});
