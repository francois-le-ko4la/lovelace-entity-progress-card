import { CARD } from '../../../utils/parameters.js';
import type { ViewCore } from '../../view/core.js';
import type { CacheValue } from '../../dom/dom-helpers.js';
import { barRootKey, type CardDom, type DomKey } from '../../dom/dom-keys.js';
import type { DivergingGradients } from '../../color/diverging-gradient.js';

type BarCssHost = { view: ViewCore; dom: CardDom };

type ProgressCssOptions = {
  barColor?: string | null;
  iconColor?: string | null;
  gradient?: string | null;
  diverging?: DivergingGradients | null;
};

// N real fill cells per fillable half, built once per render(); each cell's
// fill is pure CSS off --progress-bar-value (see CHANGELOG.md).
const buildSegmentCells = ({ view, dom, shadow }: BarCssHost & { shadow: ShadowRoot }) => {
  const active = view.isSegmented;
  const count = view.config.bar_segments as number;
  const { isCenterZero } = view;
  // .bar-segmented only resets .bar's radius and hides .inner (styles.ts).
  dom.toggleClass(CARD.htmlStructure.card.element, 'bar-segmented', active);
  if (!active) return;
  const rounded = Math.round(count);
  const make = (spec: { element: string; class: string; extraAttr?: Record<string, unknown> }) => {
    const node = document.createElement(spec.element);
    node.className = spec.class;
    Object.entries(spec.extraAttr ?? {}).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
  };
  const containerSpec = CARD.htmlStructure.elements.progressBar.segments;
  // center_zero: one N-cell row per arm (.bar-half); --bar-segments stays on
  // .bar, the one ancestor a mark and every cell share.
  const halfSpec = CARD.htmlStructure.elements.progressBar.half;
  const bars = shadow.querySelectorAll<HTMLElement>(
    `.${CSS.escape(CARD.htmlStructure.elements.progressBar.bar.class)}`,
  );
  const cellSpec = CARD.htmlStructure.elements.progressBar.segmentCell;
  bars.forEach((bar) => {
    bar.style.setProperty(CARD.style.dynamic.progressBar.segments.var, String(rounded));
    const targets = isCenterZero ? Array.from(bar.querySelectorAll(`.${CSS.escape(halfSpec.class)}`)) : [bar];
    targets.forEach((target) => {
      const container = make(containerSpec);
      for (let i = 0; i < rounded; i += 1) {
        const cell = make(cellSpec);
        cell.style.setProperty(CARD.style.dynamic.progressBar.segmentIndex.var, String(i));
        container.appendChild(cell);
      }
      // Before .inner/marks: the cells paint an opaque base, so DOM order keeps
      // marks on top.
      target.insertBefore(container, target.firstChild);
    });
  });
};

// bar_stack + center_zero: per-arm gradients/sizes (divergingGradient),
// removed when not applicable - setStyle() never unsets on its own.
const applyDivergingBarStackCSS = (dom: CardDom, rootKey: DomKey, diverging: DivergingGradients | null) => {
  const pb = CARD.style.dynamic.progressBar;
  // Nullish (no bar_stack, or one arm with no gradient) removes; a size of 0
  // is a real value and must still be written.
  (
    [
      [pb.stackGradientPos.var, diverging?.posGradient],
      [pb.stackGradientNeg.var, diverging?.negGradient],
      [pb.stackSizePos.var, diverging?.posSize],
      [pb.stackSizeNeg.var, diverging?.negSize],
    ] as [string, CacheValue][]
  ).forEach(([varName, value]) => dom.setOrRemoveStyle(rootKey, varName, value));
};

// The bar's color, and on the ring which of its two drawings can take it.
const applyBarColor = ({ view, dom }: BarCssHost, color: string | null) => {
  dom.setStyle(barRootKey(view.isRing), CARD.style.dynamic.progressBar.color.var, color);
  if (view.isRing) {
    dom.toggleClass(
      CARD.htmlStructure.card.element,
      CARD.style.dynamic.ringGradient,
      Boolean(color?.includes('gradient(')),
    );
  }
};

const applyProgressCSS = (
  { view, dom }: BarCssHost,
  progressValue: number | null,
  { barColor = null, iconColor = null, gradient = null, diverging = null }: ProgressCssOptions = {},
  isAnimated = false,
) => {
  const cardKey = CARD.htmlStructure.card.element;
  const rootKey = barRootKey(view.isRing);

  const fillColor = gradient ?? barColor;
  if (fillColor !== null) applyBarColor({ view, dom }, fillColor);
  if (iconColor !== null) dom.setStyle(cardKey, CARD.style.dynamic.iconAndShape.color.var, iconColor);

  applyDivergingBarStackCSS(dom, rootKey, diverging);

  if (progressValue !== null) {
    // On the ring, only what moves with the value: on the shape, the track and
    // the icon would be restyled with it.
    const { ringSvg, ringMark } = CARD.htmlStructure.elements;
    const valueKeys: DomKey[] = view.isRing ? [ringSvg.class, ringMark.class] : [rootKey];
    const { value, transition } = CARD.style.dynamic.progressBar;
    for (const key of valueKeys) {
      // Under an animation, the value only follows: ready for when it ends.
      dom.setOrRemoveStyle(key, transition.var, isAnimated ? '0s' : null);
      dom.setStyle(key, value.var, progressValue);
    }
    // The bar's, or the ring's stand-in: only one of them is ever built.
    for (const key of [
      CARD.htmlStructure.elements.progressBar.container.class,
      CARD.htmlStructure.elements.ringProgress.class,
    ]) {
      dom.setAttribute(key, 'aria-valuenow', Math.round(progressValue * 100));
    }
  }
};

export { buildSegmentCells, applyBarColor, applyProgressCSS };
export type { ProgressCssOptions };
