import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const { ring: RING, barAroundIcon, markShown } = CARD.style.dynamic;
const { shape, ringFill, ringMark, ringZero, ringLayer } = CARD.htmlStructure.elements;

const HOST = `ha-card.${barAroundIcon}`;
const SHAPE = `.${shape.class}`;
const FILL = `.${ringFill.class}`;
// rainbow_full's pill at the value.
const VALUE = `.${ringMark.class}`;
const ZERO = `.${ringZero.class}`;
// A watermark or peak_marker mark.
const LAYER = `.${ringLayer.class}`;
const SHOWN_LAYER = `.${markShown}${LAYER}`;

const RING_CSS = css`
/* =============================================================================
   RING (bar_position: icon)
   The fill drawn around the icon: a conic fill cut to a ring by a mask, off the
   same --progress-bar-value as the bar.
   ============================================================================= */

/* Outside the shape, 2px off it: inside, the ring ate into the icon's room. */
${HOST} {
  --ring-width: var(--epb-progress-bar-size, 3px);
  --ring-offset: calc(var(--ring-width) + 2px);
}
${HOST}.xsmall { --ring-width: var(--epb-progress-bar-size, 2px); }
${HOST}.medium { --ring-width: var(--epb-progress-bar-size, 4px); }
${HOST}.large { --ring-width: var(--epb-progress-bar-size, 6px); }
${HOST}.xlarge { --ring-width: var(--epb-progress-bar-size, 8px); }
/* The ring is 44px across, wider than the 36px section: without the card's
   padding to spill into, ha-card's overflow: hidden cut its edge. */
${HOST}.${CARD.style.dynamic.marginless}:not(.progress-badge) .${CARD.htmlStructure.sections.icon.class} {
  --current-shape-size: max(var(--shape-default-size), 44px);
}
/* A card's ring keeps one outer size whatever its width: the shape gives way
   inside it, so the icon section - and the card - never move. */
${HOST}:not(.progress-badge) ${SHAPE} {
  --current-shape-size: calc(44px - 2 * var(--ring-offset));
}
${HOST}.progress-badge {
  --ring-width: var(--epb-progress-bar-size, 4px);
}
/* Around a badge's 18px icon, each size reads one step thicker than a card's. */
${HOST}.progress-badge.xsmall { --ring-width: var(--epb-progress-bar-size, 3px); }
${HOST}.progress-badge.medium { --ring-width: var(--epb-progress-bar-size, 5px); }
${HOST}.progress-badge.large { --ring-width: var(--epb-progress-bar-size, 6px); }
/* The ring's geometry, on .shape: its ::after (the track) and .ring-fill (the
   value) inherit it. */
${HOST} ${SHAPE} {
  /* A colour, or a theme's zones as a conic gradient (ThemeManager, isRing). */
  --ring-paint: var(--epb-progress-bar-color, var(${CARD.style.dynamic.progressBar.color.var}, ${CARD.style.dynamic.progressBar.color.default}));
  --ring-track: var(${CARD.style.dynamic.progressBar.background.var}, var(--divider-color));
  --ring-cut: calc(100% - var(--ring-width));
  /* bar_ring: the arc starts at --ring-start and spans --ring-span-ratio of the
     circle; the gap is masked out, not painted over: a frameless card has no
     background to paint it with (#149). */
  --ring-span: calc(var(${RING.spanRatio.var}, 1) * 360deg);
  --ring-arc: conic-gradient(from var(${RING.start.var}, 0deg), #000 var(--ring-span), transparent 0);
  /* The inner edge: bar_ring.softness (--ring-softness), else the theme's. */
  --ring-edge: radial-gradient(farthest-side, transparent var(--ring-cut), #000 calc(var(--ring-cut) + var(${RING.softness.var}, var(--epb-ring-softness, 1px))));
  --ring-mask: var(--ring-edge), var(--ring-arc), var(--ring-gaps, linear-gradient(#000 0 0));
}
${HOST} ${SHAPE}::after,
${HOST} ${FILL} {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--ring-offset));
  border-radius: 50%;
  pointer-events: none;
  background: var(--ring-track);
  -webkit-mask: var(--ring-mask);
  -webkit-mask-composite: source-in;
  mask: var(--ring-mask);
  mask-composite: intersect;
}
/* The value on a layer of its own over the track, never under it: a translucent
   track showed the paint through, and no background is sure to be opaque. */
${HOST} ${FILL} {
  /* The filled arc runs from --ring-from to --ring-to. */
  --ring-from: 0deg;
  --ring-to: calc(var(${CARD.style.dynamic.ringValue.var}, 0) * var(--ring-span));
  z-index: 1;
  background: var(--ring-effect, none), var(--ring-paint);
  -webkit-mask: var(--ring-mask), conic-gradient(from var(${RING.start.var}, 0deg), transparent var(--ring-from), #000 0 var(--ring-to), transparent 0);
  -webkit-mask-composite: source-in;
  mask: var(--ring-mask), conic-gradient(from var(${RING.start.var}, 0deg), transparent var(--ring-from), #000 0 var(--ring-to), transparent 0);
  mask-composite: intersect;
}
${FILL} {
  display: none;
}
${HOST} ${FILL} {
  display: block;
}
/* bar_segments: the arc cut into --ring-segments blocks, each gap a wedge masked
   out of fill and track alike (center_zero: N per arm). */
${HOST}.bar-segmented ${SHAPE} {
  --ring-segment: calc(var(--ring-span) / var(${RING.segments.var}, 1));
  --ring-half-gap: calc(var(--ring-segment) * 0.1);
  --ring-gaps: repeating-conic-gradient(
    from var(${RING.start.var}, 0deg),
    transparent 0 var(--ring-half-gap),
    #000 0 calc(var(--ring-segment) - var(--ring-half-gap)),
    transparent 0 var(--ring-segment)
  );
}
/* bar_effect: a white sweep along the filled arc. glass lets the track below
   show through, like the bar's transparent .inner. */
${HOST}.${CARD.style.dynamic.progressBar.effect.glass.class} ${FILL} {
  --ring-paint: transparent;
  --ring-effect: conic-gradient(from var(${RING.start.var}, 0deg), rgba(255, 255, 255, 0.3) var(--ring-from), rgba(255, 255, 255, 0.1) var(--ring-to), transparent 0);
}
${HOST}.${CARD.style.dynamic.progressBar.effect.gradient.class} ${FILL} {
  --ring-effect: conic-gradient(from var(${RING.start.var}, 0deg), rgba(255, 255, 255, 0.4) var(--ring-from), transparent var(--ring-to));
}
${HOST}.${CARD.style.dynamic.progressBar.effect.gradientReverse.class} ${FILL} {
  --ring-effect: conic-gradient(from var(${RING.start.var}, 0deg), transparent var(--ring-from), rgba(255, 255, 255, 0.4) var(--ring-to));
}
/* center_zero: the zero sits mid-arc, the signed value grows each way from it
   by up to half the arc. */
${HOST}.center-zero ${FILL} {
  --ring-half: calc(var(--ring-span) / 2);
  --ring-from: calc(var(--ring-half) - max(var(${CARD.style.dynamic.ringValue.var}, 0) * -1, 0) * var(--ring-half));
  --ring-to: calc(var(--ring-half) + max(var(${CARD.style.dynamic.ringValue.var}, 0), 0) * var(--ring-half));
}
${HOST}.center-zero {
  --ring-center: 1;
}
${ZERO} {
  display: none;
}
/* Anything at one point of the ring - the zero, rainbow_full's value, a mark
   that is not a zone: a pill across it, turned to --ring-at (0 to 1). */
${HOST} :is(${ZERO}, ${VALUE}, ${LAYER}:is(.wm-line, .wm-triangle, .wm-round)) {
  /* Mid-ring: the shape's half, out to the ring, back by half its width. */
  --ring-radius: calc(var(--current-shape-size) / 2 + var(--ring-offset) - var(--ring-width) / 2);
  position: absolute;
  z-index: 1;
  left: 50%;
  top: 50%;
  height: calc(var(--ring-width) + 4px);
  pointer-events: none;
  transform: translate(-50%, -50%)
    rotate(calc((1 - var(--ring-flip, 1)) * var(${RING.axis.var}, 0deg) + var(--ring-flip, 1) * (var(${RING.start.var}, 0deg) + var(--ring-at) * var(${RING.spanRatio.var}, 1) * 360deg)))
    translateY(calc(-1 * var(--ring-radius)));
}
/* The middle of the arc, like the bar's zero line. */
${HOST}.center-zero ${ZERO} {
  --ring-at: 0.5;
  display: block;
  width: var(--epb-zero-mark-width, 1px);
  background: var(--epb-zero-mark-color, white);
}
/* Held at 0 until the first paint, like the bar's .inner: transition-ready
   then releases the value, and the ring fills from empty. On what draws it, not
   on .shape: registered (bootstrap.ts), it is inherited at every step, and the
   icon would be restyled with it. */
${HOST} :is(${FILL}, ${VALUE}) {
  ${CARD.style.dynamic.ringValue.var}: 0;
}
/* Same timing as the bar. */
${HOST}.transition-ready :is(${FILL}, ${VALUE}) {
  ${CARD.style.dynamic.ringValue.var}: var(${CARD.style.dynamic.progressBar.value.var}, 0);
  transition: ${CARD.style.dynamic.ringValue.var} var(--progress-transition);
}
/* rainbow_full around the icon: every zone, all the way round, and a pill at
   the value instead of a fill - the bar's own value mark, bent onto the ring. */
${HOST}.rainbow-full-bar ${SHAPE}::after {
  background: var(--ring-paint);
}
${HOST}.rainbow-full-bar ${FILL} {
  display: none;
}
${VALUE} {
  display: none;
}
${HOST}.rainbow-full-bar ${VALUE} {
  --ring-at: calc(var(--ring-center, 0) * 0.5 + var(${CARD.style.dynamic.ringValue.var}, 0) * (1 - var(--ring-center, 0) * 0.5));
  --mark-border-width: var(--epb-rainbow-marker-border-width, 1px);
  display: block;
  width: var(--epb-rainbow-marker-size, 4px);
  box-sizing: border-box;
  border-radius: 999px;
  background: var(--epb-rainbow-marker-color, var(${CARD.style.dynamic.iconAndShape.color.var}, white));
  box-shadow:
    0 0 0 var(--mark-border-width) var(--epb-rainbow-marker-border-color, rgba(255, 255, 255, 0.9)),
    0 0 var(--mark-border-width) rgba(0, 0, 0, 0.35);
  opacity: var(--epb-rainbow-marker-opacity, 1);
}
/* counterclockwise: the ring is mirrored about its start axis. */
${HOST} {
  --ring-flip: var(--ring-rtl, 1);
}
${HOST}.${CARD.style.dynamic.progressBar.orientation.counterclockwise} {
  --ring-rtl: -1;
}
/* bar_position: icon - the bar's marks, a layer each round the ring, carrying
   the bar's own shown/wm-* classes (core.ts). Zones are arcs, points pills. */
${LAYER} {
  display: none;
}
${HOST} ${SHOWN_LAYER} {
  display: block;
  position: absolute;
  z-index: 1;
  pointer-events: none;
  --wm-line-default: 2px;
}
/* As on the bar: everything below a low, a minimum or an average, everything
   above a high or a maximum, the band between the two for the range. */
${HOST} ${SHOWN_LAYER} {
  --zone-from: 0%;
  --zone-to: calc(var(--wm-value-num) * 1%);
}
${HOST} :is(.${CARD.htmlStructure.elements.ringMarks.high.class}, .${CARD.htmlStructure.elements.ringMarks.max.class}):where(.${CARD.style.dynamic.markShown})${LAYER} {
  --zone-from: calc(var(--wm-value-num) * 1%);
  --zone-to: 100%;
}
${HOST} .${CARD.htmlStructure.elements.ringMarks.range.class}:where(.${CARD.style.dynamic.markShown})${LAYER} {
  --zone-from: calc(var(--peak-min-value) * 1%);
  --zone-to: calc(var(--peak-max-value) * 1%);
}
/* A zone: the same ring, cut by the same mask, painted over its own arc. */
${HOST} ${LAYER}:is(.wm-area, .wm-blended, .wm-striped) {
  inset: calc(-1 * var(--ring-offset));
  border-radius: 50%;
  background: conic-gradient(
    from var(${RING.start.var}, 0deg),
    transparent 0 calc(var(--zone-from) * var(${RING.spanRatio.var}, 1)),
    var(--wm-color) 0 calc(var(--zone-to) * var(${RING.spanRatio.var}, 1)),
    transparent 0
  );
  -webkit-mask: var(--ring-edge), var(--ring-gaps, linear-gradient(#000 0 0));
  -webkit-mask-composite: source-in;
  mask: var(--ring-edge), var(--ring-gaps, linear-gradient(#000 0 0));
  mask-composite: intersect;
  transform: rotate(calc((1 - var(--ring-flip, 1)) * var(${RING.axis.var}, 0deg))) scaleX(var(--ring-flip, 1));
}
/* A point: a line keeps its own width, triangle and round become the
   rainbow_full marker's pin. */
${HOST} ${LAYER}:is(.wm-line, .wm-triangle, .wm-round) {
  --ring-at: calc(var(--wm-value-num) / 100);
  width: var(--wm-line-size);
  border-radius: 999px;
  background: var(--wm-color);
}
${HOST} ${LAYER}:is(.wm-triangle, .wm-round) {
  width: 4px;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.9),
    0 0 1px rgba(0, 0, 0, 0.35);
}
/* Read out, never seen: the ring's progressbar for a screen reader. */
.${CARD.htmlStructure.elements.ringProgress.class} {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
${HOST} ${SHAPE}::after,
${HOST} ${FILL} {
  transform: rotate(calc((1 - var(--ring-flip, 1)) * var(${RING.axis.var}, 0deg))) scaleX(var(--ring-flip, 1));
}
`;

export { RING_CSS };
