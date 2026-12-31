// The bar's marks on the card side: watermark and peak marker classes and CSS
// variables. The view resolves them, this paints.

import { CARD } from '../../utils/parameters.js';
import { MARK_TYPES, MARK_ZONE_TYPES, jinjaOf } from '../config/schema.js';
import type { Config } from '../../utils/types.js';
import { barRootKey, type CardDom, type DomKey } from './dom-keys.js';
import type { ViewBase } from '../view/base.js';
import type { ViewCore } from '../view/core.js';
import type { ResolvedWatermark } from '../view/watermark-view.js';
import type { MarkKey } from './structure.js';

type MarkDeps = {
  view: () => ViewCore<ViewBase>;
  dom: () => CardDom;
};

// HABase's own number pipeline, with the content and the repaint already bound.
type ApplyJinjaNumber = (
  getJinja: (c: Config) => string | undefined,
  viewProp: 'watermarkLow' | 'watermarkHigh',
) => void;

type MarkVars = {
  value: { var: string };
  opacity: { var: string };
  color: { var: string };
  lineSize: { var: string };
};

type MarkValues = { value: number; opacity: number; color?: string | null; line_size: string };

// What the config alone settles: a mark whose entity or template has no usable
// value yet is built, and hidden (#markClasses).
const askedMarks = ({ marks: { watermark, peakMarker } }: Config): MarkKey[] => {
  const asked: Record<MarkKey, boolean | undefined> = {
    low: watermark?.low.shown,
    high: watermark?.high.shown,
    range: peakMarker?.range.shown,
    min: peakMarker?.min.shown,
    max: peakMarker?.max.shown,
    avg: peakMarker?.average.shown,
  };
  return (Object.keys(asked) as MarkKey[]).filter((key) => asked[key]);
};

export { askedMarks };
export class Marks {
  readonly #deps: MarkDeps;
  // Shape applied per mark element: a new element (DOM rebuilt on a config
  // change) has no entry, so it gets its shape again.
  readonly #shapes = new WeakMap<HTMLElement, string>();

  constructor(deps: MarkDeps) {
    this.#deps = deps;
  }

  watermarkClasses() {
    const watermark = this.#deps.view().watermark.resolved;
    if (!watermark) return;

    const pb = CARD.htmlStructure.elements.progressBar;
    const ring = CARD.htmlStructure.elements.ringMarks;
    this.#markClasses([pb.highWatermark.class, ring.high.class], watermark.high, MARK_TYPES);
    this.#markClasses([pb.lowWatermark.class, ring.low.class], watermark.low, MARK_TYPES);
  }

  peakMarkerClasses() {
    const marker = this.#deps.view().entityView?.peak.resolved;
    if (!marker) return;

    const pb = CARD.htmlStructure.elements.progressBar;
    const ring = CARD.htmlStructure.elements.ringMarks;
    this.#markClasses([pb.minMarker.class, ring.min.class], marker.min, MARK_TYPES);
    this.#markClasses([pb.maxMarker.class, ring.max.class], marker.max, MARK_TYPES);
    this.#markClasses([pb.averageMarker.class, ring.avg.class], marker.average, MARK_TYPES);
    this.#markClasses([pb.rangeMarker.class, ring.range.class], marker.range, MARK_ZONE_TYPES);
  }

  // The position itself is resolved in the repaint, from the view's watermark.
  static jinjaHandlers(applyJinjaNumber: ApplyJinjaNumber): Record<string, () => void> {
    return {
      'watermark.low': () => applyJinjaNumber((c) => jinjaOf(c.marks.watermark?.low.value), 'watermarkLow'),
      'watermark.high': () => applyJinjaNumber((c) => jinjaOf(c.marks.watermark?.high.value), 'watermarkHigh'),
    };
  }

  watermarkCSS(watermark: ResolvedWatermark | null) {
    if (!watermark) return;
    const dom = this.#deps.dom();
    // Never on ha-card: a value from an entity or a template would restyle it.
    const holder = barRootKey(this.#deps.view().isRing);
    const wm = CARD.style.dynamic.watermark;
    this.#markCSS(holder, wm.low, watermark.low);
    this.#markCSS(holder, wm.high, watermark.high);
    dom.setStyle(holder, wm.opacity.var, watermark.opacity);
    dom.setStyle(holder, wm.lineSize.var, watermark.line_size);
  }

  peakMarkerCSS(marker: ViewBase['peak']['resolved']) {
    if (!marker) return;
    const dom = this.#deps.dom();
    const holder = barRootKey(this.#deps.view().isRing);
    const pm = CARD.style.dynamic.peakMarker;
    this.#markCSS(holder, pm.min, marker.min);
    this.#markCSS(holder, pm.max, marker.max);
    this.#markCSS(holder, pm.average, marker.average);
    dom.setStyle(holder, pm.lineSize.var, marker.line_size);
    // Geometry excepted: the band reads --peak-min-value/--peak-max-value,
    // both set just above whether their own mark is drawn or not.
    dom.setStyle(holder, pm.range.opacity.var, marker.range.opacity);
    dom.setOrRemoveStyle(holder, pm.range.color.var, marker.range.color);
  }

  // The bar's mark and its ring twin: at most one of them is ever built. The
  // shape class sits on the mark: one CSS rule per shape serves every family.
  #markClasses(markKeys: DomKey[], mark: { shown: boolean; type: string }, shapes: readonly string[]) {
    const dom = this.#deps.dom();
    const shape = mark.type;
    for (const markKey of markKeys) {
      const el = dom.get(markKey);
      if (!el) continue;
      dom.toggleClass(markKey, CARD.style.dynamic.markShown, mark.shown);
      if (this.#shapes.get(el) === shape) continue;
      this.#shapes.set(el, shape);
      // Every shape is toggled: toggleClass alone would leave the previous one.
      for (const candidate of shapes) dom.toggleClass(markKey, `wm-${candidate}`, candidate === shape);
    }
  }

  // A bare number, 0 to 100: the stylesheet adds the % where it needs one.
  #markCSS(key: DomKey, vars: MarkVars, mark: MarkValues) {
    const dom = this.#deps.dom();
    dom.setStyle(key, vars.value.var, mark.value);
    dom.setStyle(key, vars.opacity.var, mark.opacity);
    dom.setStyle(key, vars.lineSize.var, mark.line_size);
    dom.setOrRemoveStyle(key, vars.color.var, mark.color);
  }
}
