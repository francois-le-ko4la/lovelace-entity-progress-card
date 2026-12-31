// text_effect: contrast. Each text box is painted with the inks that read on
// the bar behind it, clipped to its glyphs and laid out as the bar is.

import { CARD } from '../../utils/parameters.js';
import { ThemeManager } from '../color/theme-manager.js';
import { fillStops, inkGradient, inkRuns, type Arm, type Rgb } from '../color/text-contrast.js';
import type { ViewCore } from '../view/core.js';
import type { DivergingGradients } from '../color/diverging-gradient.js';
import { isFullScaleColorMode } from '../config/schema.js';
import type { CardDom } from './dom-keys.js';

type Paint = { gradient?: string | null; barColor?: string | null; diverging?: DivergingGradients | null };
type Moment = { value: number | null; zones?: string | null; themeKey: string };

const { ink } = CARD.style.dynamic;
const { ellipsisWrapper, progressBar } = CARD.htmlStructure.elements;
// The boxes that cut the text off, so its ellipsis is painted too.
const INK_BOXES = `.${ellipsisWrapper.class}, .${CARD.htmlStructure.sections.contentGroup.class}`;
const WHOLE = '1';

export { INK_BOXES };
export class TextContrast {
  readonly #dom: () => CardDom;
  readonly #view: () => ViewCore;
  readonly #onUnresolved: () => void;
  // Reading a computed colour restyles the card: once per colour and theme.
  readonly #colors = new Map<string, Rgb>();
  #themeKey = '';
  #value = 0;
  #boxes: HTMLElement[] = [];
  #observer: ResizeObserver | null = null;

  constructor(dom: () => CardDom, view: () => ViewCore, onUnresolved: () => void) {
    this.#dom = dom;
    this.#view = view;
    this.#onUnresolved = onUnresolved;
  }

  get isOn(): boolean {
    return this.#view().config.text_effect === 'contrast';
  }

  // value: null keeps the last one (a Template's color, pushed on its own).
  // zones: where a gliding bar's stand, its gradient being one tick's.
  apply(paint: Paint, { value, zones = null, themeKey }: Moment) {
    if (!this.isOn) return;
    if (themeKey !== this.#themeKey) this.#colors.clear();
    this.#themeKey = themeKey;
    this.#value = value ?? this.#value;
    this.#watch();
    const inks = this.#inksOf(paint, zones);
    for (const box of this.#boxes) {
      for (const [name, next] of Object.entries(inks ?? {})) {
        if (box.style.getPropertyValue(name) !== next) box.style.setProperty(name, next);
      }
      if (!inks) box.style.removeProperty(ink.fill.var);
      TextContrast.#show(box);
    }
  }

  // Its glyphs go transparent: only once there is something to paint them with.
  static #show(box: HTMLElement) {
    const isReady = [ink.fill, ink.place].every(({ var: name }) => box.style.getPropertyValue(name) !== '');
    box.classList.toggle(ink.class, isReady);
  }

  disconnect() {
    this.#observer?.disconnect();
    this.#observer = null;
    this.#boxes = [];
  }

  #inksOf(
    { gradient = null, barColor = null, diverging = null }: Paint,
    zones: string | null,
  ): Record<string, string> | null {
    const { isCenterZero, isSegmented, config } = this.#view();
    const isFull = isFullScaleColorMode(config.bar_color_mode);
    // bar_stack's gradient comes as the bar's colour; without any, the bar
    // draws its default (bar.ts).
    const shared = zones ?? gradient ?? barColor ?? CARD.style.dynamic.progressBar.color.default;
    const arm = (own: string | null | undefined, shown: string): Arm | null => {
      const runs = inkRuns(fillStops(own ?? shared), (color) => this.#rgbOf(color));
      const size = isFull ? WHOLE : `var(${shown})`;
      return (
        runs && { runs, size, isStill: zones !== null, ...(isSegmented && { cells: config.bar_segments as number }) }
      );
    };
    const ahead = arm(diverging?.posGradient, ink.shown.var);
    const behind = isCenterZero ? arm(diverging?.negGradient, ink.shownNeg.var) : null;
    if (!ahead || (isCenterZero && !behind)) return null;
    return {
      [ink.fill.var]: inkGradient(ahead, behind),
      [ink.size.var]: String(diverging?.posSize ?? Math.max(0, this.#value)),
      [ink.sizeNeg.var]: String(diverging?.negSize ?? Math.max(0, -this.#value)),
    };
  }

  #rgbOf(color: string): Rgb | null {
    const known = this.#colors.get(color);
    if (known) return known;
    // A mistyped color draws no bar: nothing to read under the text.
    if (!CSS.supports('color', color)) return null;
    const el = this.#dom().get(CARD.htmlStructure.card.element);
    const rgb = el ? ThemeManager.resolveColorOn(el, color) : null;
    // A detached card resolves nothing: not kept, the next pass retries.
    if (rgb) this.#colors.set(color, rgb);
    else this.#onUnresolved();
    return rgb;
  }

  // Rebuilt with every render. The observer runs once the page is laid out: its
  // reads cost no reflow, and the inks are in place before the frame is drawn.
  #watch() {
    if (this.#boxes[0]?.isConnected) return;
    this.disconnect();
    const card = this.#dom().get(CARD.htmlStructure.card.element);
    const bar = card?.querySelector<HTMLElement>(`.${progressBar.bar.class}`);
    if (!card || !bar) return;
    this.#boxes = [...card.querySelectorAll<HTMLElement>(INK_BOXES)];
    this.#observer = new ResizeObserver(() => this.#place(bar));
    for (const el of [bar, ...this.#boxes]) this.#observer.observe(el);
  }

  #place(bar: HTMLElement) {
    if (!bar.offsetWidth) return;
    const { left, top, width } = bar.getBoundingClientRect();
    // Layout px: a rect is post-transform (HA's dialog zooms in).
    const scale = width / bar.offsetWidth;
    const cells = TextContrast.#cellsOf(bar);
    for (const box of this.#boxes) {
      const rect = box.getBoundingClientRect();
      const px = (value: number) => `${Math.round(value * 100) / 100}px`;
      box.style.setProperty(ink.place.var, `${px((left - rect.left) / scale)} ${px((top - rect.top) / scale)}`);
      box.style.setProperty(ink.area.var, `${px(bar.offsetWidth)} ${px(bar.offsetHeight)}`);
      for (const [name, next] of Object.entries(cells)) box.style.setProperty(name, next);
      TextContrast.#show(box);
    }
  }

  // bar_segments: a cell and a gap, in share of the bar's length.
  static #cellsOf(bar: HTMLElement): Record<string, string> {
    const [first, second] = [...bar.querySelectorAll(`.${progressBar.segmentCell.class}`)].map((cell) =>
      cell.getBoundingClientRect(),
    );
    if (!first || !second) return {};
    const whole = bar.getBoundingClientRect();
    const isUpright = first.left === second.left;
    const length = isUpright ? whole.height : whole.width;
    const cell = isUpright ? first.height : first.width;
    const step = Math.abs(isUpright ? first.top - second.top : first.left - second.left);
    const share = (value: number) => `${(value / length) * 100}%`;
    return { [ink.cell.var]: share(cell), [ink.gap.var]: share(step - cell) };
  }
}
