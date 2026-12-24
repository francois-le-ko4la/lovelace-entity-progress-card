/*
 * The alert layer is placed inside the card's host. An old Chromium measures
 * offsetLeft/offsetTop from past that host: in a stack, the blink and the ping
 * landed on the next card.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { offsetInHost } from '../../../src/card/dom/offset-in-host.js';

const box = (offsetLeft: number, offsetTop: number, offsetParent: unknown = null) =>
  ({ offsetLeft, offsetTop, offsetParent }) as unknown as HTMLElement;

describe('offsetInHost', () => {
  const stack = box(0, 0);

  test('measured from the host: taken as is, wherever the host sits', () => {
    const host = box(199, 64, stack);
    assert.deepEqual(offsetInHost(box(0, 0, host), host), { x: 0, y: 0 });
    assert.deepEqual(offsetInHost(box(4, 2, host), host), { x: 4, y: 2 });
  });

  test("measured from the stack: the host's own offset comes off", () => {
    const host = box(199, 64, stack);
    assert.deepEqual(offsetInHost(box(199, 64, stack), host), { x: 0, y: 0 });
    assert.deepEqual(offsetInHost(box(203, 66, stack), host), { x: 4, y: 2 });
  });
});
