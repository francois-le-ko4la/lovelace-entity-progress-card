import { CARD } from '../../../utils/parameters.js';
import type { ViewBase } from '../../view/base.js';
import { INK_BOXES } from '../../dom/text-contrast.js';

// What a timer's animation moves. frameAt: for a share of the bar, 0 to 1.
// stops: the shares where a straight move bends, easing: between two of them,
// linear by default. isStale: made for another size. repaint: its colors, on
// each tick. undo: what it changed.
type MovingPart = {
  element: Element;
  frameAt: (share: number) => Keyframe;
  stops?: number[];
  easing?: (from: number, to: number) => string;
  isStale?: () => boolean;
  repaint?: (zones: string | null) => void;
  undo?: () => void;
};
// key: what the parts depend on. No parts: nothing to move yet.
type MovingParts = { key: string; parts: () => MovingPart[] };

const { inner, valueMarker, markerTrack } = CARD.htmlStructure.elements.progressBar;
const LAYER_SIZE = '--inner-size';
const MARK_BORDER = '--mark-border-width';

// bar.ts's --bar-x and --bar-y, whose classes reach the card a frame later.
const axesOf = ({ isVerticalBar, isDownBar }: Pick<ViewBase, 'isVerticalBar' | 'isDownBar'>) => {
  if (!isVerticalBar) return { x: 1, y: 0 };
  return { x: 0, y: isDownBar ? 1 : -1 };
};
type Axes = ReturnType<typeof axesOf>;

const slide = ({ x, y }: Axes, percent: number) => ({ transform: `translate(${x * percent}%, ${y * percent}%)` });

// Under glass and gradient, whose layer always spans the fill: stretched with
// it. bar-variants.ts scales that layer against the slide instead, on a pseudo
// element Chromium animates on the main thread.
const stretchedFill = (fill: HTMLElement, axes: Axes): MovingPart => {
  const { x, y } = axes;
  fill.style.transformOrigin = `${50 - x * 50}% ${50 - y * 50}%`;
  fill.style.setProperty(LAYER_SIZE, '1');
  return {
    element: fill,
    frameAt: (share) => ({ transform: `scale(${1 - Math.abs(x) * (1 - share)}, ${1 - Math.abs(y) * (1 - share)})` }),
    undo: () => {
      fill.style.removeProperty('transform-origin');
      fill.style.removeProperty(LAYER_SIZE);
    },
  };
};

// A theme's zones belong to the track: a layer goes back by what the fill goes
// forward, and they stand still behind its edge.
const zonesLayer = (fill: HTMLElement, axes: Axes, zones: string): MovingPart => {
  const layer = document.createElement('span');
  layer.className = CARD.style.dynamic.timerZones;
  let painted: string | null = null;
  const repaint = (next: string | null) => {
    if (next === painted) return;
    painted = next;
    layer.style.backgroundImage = `var(--epb-progress-bar-color, ${next})`;
  };
  repaint(zones);
  fill.prepend(layer);
  return {
    element: layer,
    frameAt: (share) => slide(axes, (1 - share) * 100),
    repaint,
    undo: () => layer.remove(),
  };
};

// For what moves with its value, painted on the main thread: drawn 60 times a
// second otherwise. Round the whole ring, a quarter of a pixel each.
const VALUE_STEPS = 400;
const inSteps = (from: number, to: number) => `steps(${Math.max(1, Math.round(Math.abs(to - from) * VALUE_STEPS))})`;

// text_effect: contrast, whose inks end where the bar does.
const inkParts = (card: HTMLElement, { config }: Pick<ViewBase, 'config'>): MovingPart[] => {
  if (config.text_effect !== 'contrast' || typeof globalThis.CSS?.registerProperty !== 'function') return [];
  return [...card.querySelectorAll<HTMLElement>(INK_BOXES)].map((element) => ({
    element,
    frameAt: (share) => ({ [CARD.style.dynamic.ink.shown.var]: String(share) }),
    easing: inSteps,
  }));
};

const fillParts = (
  card: HTMLElement,
  bar: Pick<ViewBase, 'isVerticalBar' | 'isDownBar' | 'trackZones' | 'config'>,
  hasSheen: boolean,
): MovingParts | null => {
  const fill = card.querySelector<HTMLElement>(`.${inner.class}.positive`);
  if (!fill?.animate) return null;
  const axes = axesOf(bar);
  const zones = bar.trackZones;
  return {
    key: `${hasSheen}|${zones !== null}`,
    parts: () => {
      const inks = inkParts(card, bar);
      if (hasSheen) return [stretchedFill(fill, axes), ...inks];
      const sliding = { element: fill, frameAt: (share: number) => slide(axes, (share - 1) * 100) };
      return zones ? [sliding, zonesLayer(fill, axes, zones), ...inks] : [sliding, ...inks];
    },
  };
};

// Its track moves, in px: a share of the track (rainbow.ts) would stop between
// two screen pixels. Measured once, then watched: reading a size on each tick
// lays the page out again.
const movingMarker = (track: HTMLElement, marker: HTMLElement, { x, y }: Axes): MovingPart => {
  const measure = () => (x ? track.clientWidth : track.clientHeight);
  const length = measure();
  // rainbow.ts keeps a lying bar's marker, its ring included, inside.
  const ring = parseFloat(getComputedStyle(marker).getPropertyValue(MARK_BORDER)) || 0;
  const half = (x ? marker.offsetWidth : marker.offsetHeight) / 2;
  const margin = x ? Math.min(length / 2, half + ring) : 0;
  // From one screen pixel to the next: in between, its thin ring is smoothed
  // one way then the other, and flickers.
  const pixels = window.devicePixelRatio || 1;
  const at = (share: number) => {
    const place = Math.max(margin, Math.min(length - margin, share * length));
    return Math.round(place * pixels) / pixels;
  };
  let isStale = false;
  const observer = new ResizeObserver(() => {
    isStale = measure() !== length;
  });
  observer.observe(track);
  return {
    element: track,
    frameAt: (share) => ({ transform: `translate(${x * at(share)}px, ${y * at(share)}px)` }),
    stops: margin ? [margin / length, 1 - margin / length] : [],
    easing: (from, to) => `steps(${Math.max(1, Math.round(Math.abs(at(to) - at(from)) * pixels))})`,
    isStale: () => isStale || (window.devicePixelRatio || 1) !== pixels,
    undo: () => observer.disconnect(),
  };
};

const markerParts = (card: HTMLElement, bar: Pick<ViewBase, 'isVerticalBar' | 'isDownBar'>): MovingParts | null => {
  const marker = card.querySelector<HTMLElement>(`.${valueMarker.class}`);
  const track = card.querySelector<HTMLElement>(`.${markerTrack.class}`);
  if (!marker || !track?.animate) return null;
  return {
    key: valueMarker.class,
    // No size before its classes land, a frame after the first paint.
    parts: () => (marker.offsetWidth > 0 ? [movingMarker(track, marker, axesOf(bar))] : []),
  };
};

// The ring has nothing to slide: its value itself moves, as the number type
// bootstrap.ts gives it, and ring.ts draws every shape from it.
const ringParts = (card: HTMLElement): MovingParts | null => {
  const { ringSvg, ringMark } = CARD.htmlStructure.elements;
  const { ringValue, progressBar } = CARD.style.dynamic;
  const svg = card.querySelector<SVGElement>(`.${ringSvg.class}`);
  const mark = card.querySelector<HTMLElement>(`.${ringMark.class}`);
  if (!card.animate || typeof globalThis.CSS?.registerProperty !== 'function') return null;
  const frameAt = (share: number) => ({ [ringValue.var]: String(share) });
  return {
    key: ringValue.var,
    parts: () => {
      // The value the card writes on the svg stays there, for when this ends.
      const shapes = [...(svg?.children ?? [])] as SVGElement[];
      for (const { style } of shapes) style.setProperty(progressBar.value.var, `var(${ringValue.var})`);
      const undo = () => {
        for (const { style } of shapes) style.removeProperty(progressBar.value.var);
      };
      return [
        ...(svg ? [{ element: svg, frameAt, easing: inSteps, undo }] : []),
        ...(mark ? [{ element: mark, frameAt, easing: inSteps }] : []),
      ];
    },
  };
};

export { fillParts, markerParts, ringParts };
export type { MovingPart };
