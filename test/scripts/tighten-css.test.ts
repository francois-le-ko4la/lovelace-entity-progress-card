import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { tightenCss } from '../../scripts/lib/tighten-css.js';

describe('tightenCss', () => {
  const cases: [string, string, string][] = [
    ['var() fallbacks', '.a{top:var(--x, var(--y, 1px))}', '.a{top:var(--x,var(--y,1px))}'],
    ['custom property values', '.a{--x: calc( 2 * var(--y) / 3 );--z: 1px}', '.a{--x:calc(2*var(--y)/3);--z:1px}'],
    ['the spaces of + and -', '.a{--x: calc(1px + (2px - 3px))}', '.a{--x:calc(1px + (2px - 3px))}'],
    ['a universal selector', '.a * .b,.a>*+*{top:0}', '.a * .b,.a>*+*{top:0}'],
    ['strings', '.a{--x: "a , ( b * c )";content:"( a )"}', '.a{--x:"a , ( b * c )";content:"( a )"}'],
    [
      'a data URL',
      `.a{--x: url("data:image/svg+xml;utf8,<a b='0 , 0'/>")}`,
      `.a{--x:url("data:image/svg+xml;utf8,<a b='0 , 0'/>")}`,
    ],
    [
      'conditions',
      '@supports (top: round(down,1px,1px)) and (a: b){.a{top:0}}',
      '@supports (top: round(down,1px,1px)) and (a: b){.a{top:0}}',
    ],
  ];
  for (const [name, input, expected] of cases) {
    test(name, () => assert.equal(tightenCss(input), expected));
  }
});
