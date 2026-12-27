// The elements a card drives through its DOMHelper, by class. A name missing
// here is a compile error, where it used to be a write that did nothing.

import { CARD } from '../../utils/parameters.js';
import type { DOMHelper } from './dom-helpers.js';

const { elements } = CARD.htmlStructure;
const { progressBar, ringMarks } = elements;

type Structure = typeof CARD.htmlStructure;

// Registered after each render, when the structure has them.
const DOM_KEYS = [
  progressBar.container.class,
  elements.icon.class,
  elements.badge.icon.class,
  elements.trendIndicator.icon.class,
  elements.label.class,
  elements.nameMain.class,
  elements.nameExtra.class,
  elements.secondaryInfoMain.class,
  elements.secondaryInfoState.class,
  elements.secondaryInfoExtra.class,
  elements.secondaryInfoExtra2.class,
  progressBar.lowWatermark.class,
  progressBar.highWatermark.class,
  progressBar.rangeMarker.class,
  progressBar.minMarker.class,
  progressBar.maxMarker.class,
  progressBar.averageMarker.class,
  ringMarks.low.class,
  ringMarks.high.class,
  ringMarks.range.class,
  ringMarks.min.class,
  ringMarks.max.class,
  ringMarks.avg.class,
  elements.ringProgress.class,
  elements.ringSvg.class,
  elements.ringMark.class,
  elements.shape.class,
] as const;

// ext:*: Home Assistant's own elements around a Tile Feature.
type DomKey =
  | (typeof DOM_KEYS)[number]
  | Structure['card']['element']
  | Structure['sections']['alertLayer']['class']
  | 'ext:card'
  | 'ext:container'
  | 'ext:features'
  | 'ext:card-container';

type CardDom = DOMHelper<DomKey>;

// A plain text slot and what it reads.
type StandardField = { className: DomKey; value: string | null };

// Where the bar's own variables go: the root of what reads them. On ha-card, a
// custom property restyles every element of the card at each change.
const barRootKey = (isRing: boolean): DomKey => (isRing ? elements.shape.class : progressBar.container.class);

export { DOM_KEYS, barRootKey };
export type { CardDom, DomKey, StandardField };
